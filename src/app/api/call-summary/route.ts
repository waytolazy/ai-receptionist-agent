import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendSummaryEmail } from "@/lib/email";
import { checkWebhookSecret } from "@/lib/webhook-auth";

// POST /api/call-summary
//
// Webhook endpoint that Vapi or Retell calls when a call wraps up.
//
// TODO(Vapi): in your assistant's "Server URL" setting, point the
//   `end-of-call-report` event at https://YOUR-DOMAIN/api/call-summary.
//   Vapi sends a payload shaped like:
//   {
//     "message": {
//       "type": "end-of-call-report",
//       "call": { "id": "...", "customer": { "number": "+1..." }, ... },
//       "summary": "...",
//       "transcript": "..."
//     }
//   }
//
// TODO(Retell): in the agent settings set `webhook_url` to this endpoint.
//   Retell sends:
//   {
//     "event": "call_ended",
//     "call": { "call_id": "...", "from_number": "+1...", "transcript": "...", "call_analysis": { "call_summary": "..." } }
//   }
//
// We accept both shapes and normalize them.
//
// Auth: shared secret validated via checkWebhookSecret (WEBHOOK_SECRET env).
//   Accepts `X-Webhook-Secret` (custom header) or `x-vapi-secret` (Vapi's
//   built-in Server URL Secret field). See src/lib/webhook-auth.ts.

interface NormalizedSummary {
  business_id: string;
  caller_phone: string | null;
  caller_name: string | null;
  duration_seconds: number | null;
  summary: string;
  transcript: string | null;
  call_started_at: string | null;
}

export async function POST(req: NextRequest) {
  if (!checkWebhookSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // ONLY act on end-of-call-report. Vapi sends many event types to the same
  // server URL (status updates, transcripts, etc); we ignore everything else
  // so we don't spam the call_logs table.
  const eventType =
    pickString(raw, ["message", "type"]) ??
    pickString(raw, "event") ??
    pickString(raw, "type");

  const isEndOfCall =
    eventType === "end-of-call-report" || // Vapi
    eventType === "call_ended" ||           // Retell
    eventType === "call_analyzed";          // Retell (analysis ready)

  if (!isEndOfCall) {
    // Acknowledge so Vapi doesn't retry, but don't save anything.
    return NextResponse.json({ ok: true, ignored: eventType ?? "unknown" });
  }

  // We expect the caller to pass `business_id` somewhere we can find it.
  // Easiest setup: append ?business_id=... to the webhook URL in Vapi/Retell.
  // Also accepted: top-level body, metadata, assistant metadata.
  const url = new URL(req.url);
  const business_id =
    url.searchParams.get("business_id") ??
    pickString(raw, "business_id") ??
    pickString(raw, ["metadata", "business_id"]) ??
    pickString(raw, ["message", "metadata", "business_id"]) ??
    pickString(raw, ["message", "assistant", "metadata", "business_id"]) ??
    pickString(raw, ["call", "metadata", "business_id"]) ??
    pickString(raw, ["assistant", "metadata", "business_id"]);

  if (!business_id) {
    return NextResponse.json(
      { error: "business_id is required (pass it as call metadata)" },
      { status: 400 }
    );
  }

  const normalized = normalizeWebhook(raw, business_id);

  const supabase = getSupabaseAdmin();

  // Save the call log first.
  const { error: logErr } = await supabase.from("call_logs").insert({
    business_id: normalized.business_id,
    caller_phone: normalized.caller_phone,
    caller_name: normalized.caller_name,
    duration_seconds: normalized.duration_seconds,
    summary: normalized.summary,
    transcript: normalized.transcript,
    raw_payload: raw,
    call_started_at: normalized.call_started_at,
  });
  if (logErr) {
    return NextResponse.json({ error: logErr.message }, { status: 500 });
  }

  // Look up the business to find the owner's email.
  const { data: biz } = await supabase
    .from("businesses")
    .select("name, summary_email")
    .eq("id", business_id)
    .maybeSingle();

  if (biz?.summary_email && normalized.summary) {
    try {
      await sendSummaryEmail({
        to: biz.summary_email,
        businessName: biz.name,
        callerName: normalized.caller_name,
        callerPhone: normalized.caller_phone,
        summary: normalized.summary,
        durationSeconds: normalized.duration_seconds,
      });
    } catch (err) {
      // Don't fail the webhook on email errors — the log is already saved.
      // eslint-disable-next-line no-console
      console.error("Failed to send summary email", err);
    }
  }

  return NextResponse.json({ ok: true });
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function normalizeWebhook(
  raw: Record<string, unknown>,
  business_id: string
): NormalizedSummary {
  // Vapi shape: payload.message.{summary,transcript,call:{customer:{number},startedAt,endedAt}}
  const vapi = (raw as { message?: Record<string, unknown> }).message;

  // Retell shape: payload.{event, call:{from_number, start_timestamp, end_timestamp, transcript, call_analysis:{call_summary}}}
  const retellCall = (raw as { call?: Record<string, unknown> }).call;

  if (vapi && typeof vapi === "object") {
    const call = (vapi.call ?? {}) as Record<string, unknown>;
    // Vapi has moved fields around between versions: customer may live on
    // message.call.customer OR message.customer, the summary on
    // message.summary OR message.analysis.summary, and timestamps on
    // message.call OR the message itself. Check both so an SDK update
    // doesn't silently blank out call logs.
    const customer = (call.customer ??
      (vapi as Record<string, unknown>).customer ??
      {}) as Record<string, unknown>;
    const startedAt = pickString(call, "startedAt") ?? pickString(vapi, "startedAt");
    const endedAt = pickString(call, "endedAt") ?? pickString(vapi, "endedAt");
    return {
      business_id,
      caller_phone: pickString(customer, "number"),
      caller_name: pickString(customer, "name"),
      duration_seconds:
        durationFromIso(startedAt, endedAt) ??
        secondsFrom(pickNumber(vapi, "durationSeconds")),
      summary:
        pickString(vapi, "summary") ?? pickString(vapi, ["analysis", "summary"]) ?? "",
      transcript:
        pickString(vapi, "transcript") ?? pickString(vapi, ["artifact", "transcript"]),
      call_started_at: startedAt,
    };
  }

  if (retellCall && typeof retellCall === "object") {
    const startMs = pickNumber(retellCall, "start_timestamp");
    const endMs = pickNumber(retellCall, "end_timestamp");
    const analysis = (retellCall.call_analysis ?? {}) as Record<string, unknown>;
    return {
      business_id,
      caller_phone: pickString(retellCall, "from_number"),
      caller_name: pickString(retellCall, "from_name"),
      duration_seconds:
        startMs != null && endMs != null ? Math.round((endMs - startMs) / 1000) : null,
      summary: pickString(analysis, "call_summary") ?? "",
      transcript: pickString(retellCall, "transcript"),
      call_started_at: startMs != null ? new Date(startMs).toISOString() : null,
    };
  }

  // Generic / manual shape — useful for testing with curl.
  return {
    business_id,
    caller_phone: pickString(raw, "caller_phone"),
    caller_name: pickString(raw, "caller_name"),
    duration_seconds: pickNumber(raw, "duration_seconds"),
    summary: pickString(raw, "summary") ?? "",
    transcript: pickString(raw, "transcript"),
    call_started_at: pickString(raw, "call_started_at"),
  };
}

function pickString(
  obj: unknown,
  path: string | string[]
): string | null {
  const v = pick(obj, path);
  return typeof v === "string" ? v : null;
}

function pickNumber(obj: unknown, path: string | string[]): number | null {
  const v = pick(obj, path);
  return typeof v === "number" ? v : null;
}

function pick(obj: unknown, path: string | string[]): unknown {
  const keys = Array.isArray(path) ? path : [path];
  let cur: unknown = obj;
  for (const k of keys) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}

function secondsFrom(n: number | null): number | null {
  return n != null ? Math.round(n) : null;
}

function durationFromIso(start: string | null, end: string | null): number | null {
  if (!start || !end) return null;
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e)) return null;
  return Math.round((e - s) / 1000);
}
