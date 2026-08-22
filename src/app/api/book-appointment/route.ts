import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { checkWebhookSecret } from "@/lib/webhook-auth";

// POST /api/book-appointment
//
// Called by the AI agent when a caller wants to book an appointment.
// Saves the request to Supabase and returns a success JSON.
//
// Accepts both:
//   1) Direct shape (curl / Retell): { business_id, name, phone, service, date, time, notes }
//   2) Vapi tool-call shape: { message: { toolCallList: [{ id, function: { arguments: {...} } }] } }
//
// For Vapi we MUST respond with { results: [{ toolCallId, result }] } so the
// model knows the tool finished. Otherwise the assistant just hangs.

interface BookingArgs {
  business_id?: string;
  name?: string;
  phone?: string;
  service?: string;
  date?: string;
  time?: string;
  notes?: string;
}

interface ParsedCall {
  args: BookingArgs;
  toolCallId: string | null;   // present for Vapi
}

export async function POST(req: NextRequest) {
  if (!checkWebhookSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Allow business_id as a query param fallback (same trick as /api/call-summary).
  const url = new URL(req.url);
  const queryBusinessId = url.searchParams.get("business_id");

  const calls = parseCalls(raw, queryBusinessId);

  if (calls.length === 0) {
    return NextResponse.json(
      { error: "No tool call or booking payload found" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const results: { toolCallId: string | null; result: string }[] = [];

  for (const { args, toolCallId } of calls) {
    if (!args.business_id || !args.name || !args.phone) {
      results.push({
        toolCallId,
        result: "Missing required fields (business_id, name, phone).",
      });
      continue;
    }

    const { data, error } = await supabase
      .from("appointment_requests")
      .insert({
        business_id: args.business_id,
        customer_name: args.name.trim(),
        customer_phone: args.phone.trim(),
        service: args.service ?? null,
        appointment_date: normalizeDate(args.date),
        appointment_time: normalizeTime(args.time),
        notes: args.notes ?? null,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) {
      // eslint-disable-next-line no-console
      console.error("[book-appointment] insert failed", error);
      results.push({
        toolCallId,
        result: `Sorry, we couldn't save that booking: ${error.message}`,
      });
      continue;
    }

    results.push({
      toolCallId,
      result: `Booked. Appointment ID ${data.id}. The shop will confirm by text shortly.`,
    });
  }

  // Vapi expects { results: [{ toolCallId, result }] }
  if (calls.some((c) => c.toolCallId)) {
    return NextResponse.json({
      results: results.map((r) => ({
        toolCallId: r.toolCallId,
        result: r.result,
      })),
    });
  }

  // Direct/curl style — return the simple ok shape.
  return NextResponse.json(
    {
      ok: true,
      message: results[0]?.result ?? "Booked",
    },
    { status: 201 }
  );
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

// Pulls one or more booking calls out of whatever shape Vapi/Retell/curl sent.
function parseCalls(
  raw: Record<string, unknown>,
  fallbackBusinessId: string | null
): ParsedCall[] {
  const message = (raw as { message?: Record<string, unknown> }).message;

  // Vapi tool-calls payload
  if (message && Array.isArray((message as { toolCallList?: unknown[] }).toolCallList)) {
    const list = (message as { toolCallList: unknown[] }).toolCallList;
    return list
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const e = entry as Record<string, unknown>;
        const fn = (e.function ?? {}) as Record<string, unknown>;
        let argsRaw: unknown = fn.arguments;
        if (typeof argsRaw === "string") {
          try {
            argsRaw = JSON.parse(argsRaw);
          } catch {
            argsRaw = {};
          }
        }
        const args = (argsRaw ?? {}) as BookingArgs;
        if (!args.business_id && fallbackBusinessId) {
          args.business_id = fallbackBusinessId;
        }
        return {
          args,
          toolCallId: typeof e.id === "string" ? e.id : null,
        };
      })
      .filter((x): x is ParsedCall => x !== null);
  }

  // Direct shape (curl / Retell)
  const direct = raw as BookingArgs;
  if (!direct.business_id && fallbackBusinessId) {
    direct.business_id = fallbackBusinessId;
  }
  return [{ args: direct, toolCallId: null }];
}

// Vapi may give us natural-language dates/times — let it slide if not parseable
// (we save NULL rather than crashing). For YYYY-MM-DD / HH:MM we just pass through.
function normalizeDate(d: string | undefined): string | null {
  if (!d) return null;
  // Already ISO-ish
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const t = Date.parse(d);
  if (Number.isNaN(t)) return null;
  return new Date(t).toISOString().slice(0, 10);
}

function normalizeTime(t: string | undefined): string | null {
  if (!t) return null;
  // Already 24h HH:MM or HH:MM:SS
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(t)) {
    const [h, m] = t.split(":");
    return `${h.padStart(2, "0")}:${m}`;
  }
  // Try parsing "2pm", "2:30 PM"
  const match = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = match[2] ?? "00";
    const ampm = match[3].toLowerCase();
    if (ampm === "pm" && h < 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${m}`;
  }
  return null;
}
