import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { checkWebhookSecret } from "@/lib/webhook-auth";
import type { BusinessHours } from "@/lib/types";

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
//
// IMPORTANT: this endpoint ALWAYS saves the request (status "pending") so no
// lead is ever lost, even when the requested time looks bad. What changed is
// that it now actually checks the requested date/time against the business's
// hours and its other appointment_requests before answering, and tells the
// AI the truth instead of always saying "Booked!" regardless of conflicts.
// The AI is expected to relay that to the caller (offer another time / say a
// human will confirm) rather than promise a slot that isn't real. A human
// still has to review + confirm every request in the dashboard
// (/business/[id] > Appointment requests) — this is a smarter intake, not a
// fully automated calendar.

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
  toolCallId: string | null; // present for Vapi
}

const DEFAULT_DURATION_MINUTES = 60;
// Matches the "leave at least 30 minutes between bookings" rule shops set in
// Booking rules — enforced here for real instead of just hoping the model
// remembers it mid-call.
const BUFFER_MINUTES = 30;

type AvailabilityFlag = "ok" | "no_datetime" | "past_date" | "outside_hours" | "conflict";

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

  // The caller's REAL number, straight from Vapi's call object. Used to
  // rescue bookings where the model invented a phone number or parroted the
  // business's own number out of its prompt instead of asking the caller.
  const vapiCallerNumber = extractVapiCallerNumber(raw);

  if (calls.length === 0) {
    return NextResponse.json(
      { error: "No tool call or booking payload found" },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const results: { toolCallId: string | null; result: string }[] = [];
  let anySaved = false;
  let anyInsertError = false;

  for (const { args, toolCallId } of calls) {
    if (!args.business_id || !args.name) {
      results.push({
        toolCallId,
        result: "Missing required fields (business_id, name, phone).",
      });
      continue;
    }

    // One lookup for both the phone sanity-check and the hours check.
    const { data: biz } = await supabase
      .from("businesses")
      .select("business_hours, receptionist_phone")
      .eq("id", args.business_id)
      .maybeSingle();

    const phone = resolveCustomerPhone(
      args.phone,
      vapiCallerNumber,
      biz?.receptionist_phone ?? null
    );
    if (!phone) {
      results.push({
        toolCallId,
        result: "Missing required fields (business_id, name, phone).",
      });
      continue;
    }

    const date = normalizeDate(args.date);
    const time = normalizeTime(args.time);

    const flag = await checkAvailability(
      supabase,
      args.business_id,
      (biz?.business_hours ?? {}) as BusinessHours,
      date,
      time,
      args.service
    );

    const flagPrefix =
      flag === "outside_hours"
        ? "[OUTSIDE BUSINESS HOURS] "
        : flag === "conflict"
        ? "[POSSIBLE DOUBLE-BOOK] "
        : flag === "past_date"
        ? "[DATE IN PAST] "
        : "";
    const notes = flagPrefix
      ? `${flagPrefix}${args.notes ?? ""}`.trim()
      : args.notes ?? null;

    const { data, error } = await supabase
      .from("appointment_requests")
      .insert({
        business_id: args.business_id,
        customer_name: args.name.trim(),
        customer_phone: phone,
        service: args.service?.trim() || null,
        appointment_date: date,
        appointment_time: time,
        notes,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) {
      // eslint-disable-next-line no-console
      console.error("[book-appointment] insert failed", error);
      anyInsertError = true;
      results.push({
        toolCallId,
        result: `Sorry, we couldn't save that booking: ${error.message}`,
      });
      continue;
    }

    anySaved = true;
    results.push({ toolCallId, result: resultMessage(flag, data.id) });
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

  // Direct/curl style — return the simple ok shape, and be honest about
  // failure: a request that didn't save must not answer 201 ok:true.
  return NextResponse.json(
    {
      ok: anySaved,
      message: results[0]?.result ?? "Booked",
    },
    // 201 saved · 500 DB insert failed · 400 request was missing fields
    { status: anySaved ? 201 : anyInsertError ? 500 : 400 }
  );
}

// ----------------------------------------------------------------------------
// Availability check
// ----------------------------------------------------------------------------

// Best-effort, no external calendar involved — just this business's own hours
// and its other pending/confirmed appointment_requests. Never throws; on any
// lookup failure it falls back to "ok" so a request is never silently dropped
// just because the availability check itself broke.
async function checkAvailability(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  businessId: string,
  hours: BusinessHours,
  date: string | null,
  time: string | null,
  requestedService: string | undefined
): Promise<AvailabilityFlag> {
  if (!date || !time) return "no_datetime";

  // The model has no idea what today's date is unless the prompt tells it,
  // so "Friday" can resolve to a date months in the past. One day of grace
  // covers timezone skew between the server (UTC) and the business.
  if (isInPast(date)) return "past_date";

  try {
    const [servicesRes, existingRes] = await Promise.all([
      supabase.from("services").select("name, duration_minutes").eq("business_id", businessId),
      supabase
        .from("appointment_requests")
        .select("service, appointment_time")
        .eq("business_id", businessId)
        .eq("appointment_date", date)
        .in("status", ["pending", "confirmed"]),
    ]);

    const services = (servicesRes.data ?? []) as {
      name: string;
      duration_minutes: number | null;
    }[];

    const duration = findDuration(requestedService, services);

    if (!isWithinHours(date, time, duration, hours)) return "outside_hours";

    const [start, end] = timeRangeMinutes(time, duration);

    const existing = (existingRes.data ?? []) as {
      service: string | null;
      appointment_time: string | null;
    }[];

    const hasConflict = existing.some((row) => {
      if (!row.appointment_time) return false;
      const otherDuration = findDuration(row.service ?? undefined, services);
      const [otherStart, otherEnd] = timeRangeMinutes(row.appointment_time.slice(0, 5), otherDuration);
      return rangesOverlap(start - BUFFER_MINUTES, end + BUFFER_MINUTES, otherStart, otherEnd);
    });

    return hasConflict ? "conflict" : "ok";
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[book-appointment] availability check failed", err);
    return "ok";
  }
}

function resultMessage(flag: AvailabilityFlag, appointmentId: string): string {
  switch (flag) {
    case "outside_hours":
      return `Saved as a request, but that time is outside business hours — ask the caller for a different time, or let them know the shop will call to reschedule. Appointment ID ${appointmentId}.`;
    case "conflict":
      return `Saved as a request, but there's already another booking near that time — let the caller know it's not guaranteed yet and the shop will confirm the exact time by text. Appointment ID ${appointmentId}.`;
    case "no_datetime":
      return `Saved the request, but no clear date or time was captured — let the caller know someone will call to schedule. Appointment ID ${appointmentId}.`;
    case "past_date":
      return `Saved as a request, but the requested date is in the past — you may have miscalculated it. Ask the caller to confirm the exact day and month, then book again with the corrected date. Appointment ID ${appointmentId}.`;
    default:
      return `Booked. That time looks open. Appointment ID ${appointmentId}. The shop will confirm by text shortly.`;
  }
}

function findDuration(
  serviceName: string | undefined,
  services: { name: string; duration_minutes: number | null }[]
): number {
  if (serviceName) {
    const norm = serviceName.trim().toLowerCase();
    const match =
      services.find((s) => s.name.trim().toLowerCase() === norm) ??
      services.find((s) => {
        const svcNorm = s.name.trim().toLowerCase();
        return norm.includes(svcNorm) || svcNorm.includes(norm);
      });
    if (match?.duration_minutes) return match.duration_minutes;
  }
  return DEFAULT_DURATION_MINUTES;
}

// True when dateStr is more than one day before "today" in UTC. The one-day
// grace means a legit same-day/last-night booking near midnight is never
// wrongly flagged, while a hallucinated date months back always is.
function isInPast(dateStr: string): boolean {
  const yesterdayUtc = new Date(Date.now() - 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  return dateStr < yesterdayUtc;
}

function dayKey(dateStr: string): keyof BusinessHours {
  const keys: (keyof BusinessHours)[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const d = new Date(`${dateStr}T00:00:00Z`);
  return keys[d.getUTCDay()];
}

// Duration-aware hours check, compared in minutes (not strings) so un-padded
// times like "8:00" still compare correctly. The WHOLE job must fit inside
// the day's hours: a 4-hour Full Detail can't start at 5pm when the shop
// closes at 6 — that used to slip through when only the start time was checked.
function isWithinHours(
  date: string,
  time: string,
  durationMinutes: number,
  hours: BusinessHours
): boolean {
  // No hours configured at all for this business — treat as unknown rather
  // than flagging every single request as outside hours.
  if (Object.keys(hours).length === 0) return true;

  const day = hours[dayKey(date)];
  if (!day || (day as { closed?: boolean }).closed) return false;
  const { open, close } = day as { open: string; close: string };
  if (!open || !close) return false;

  const openMin = toMinutes(open);
  const closeMin = toMinutes(close);
  const startMin = toMinutes(time);
  // Malformed hours strings — don't punish the caller for bad config.
  if (Number.isNaN(openMin) || Number.isNaN(closeMin) || Number.isNaN(startMin)) {
    return true;
  }

  return startMin >= openMin && startMin < closeMin && startMin + durationMinutes <= closeMin;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function timeRangeMinutes(time: string, duration: number): [number, number] {
  const start = toMinutes(time);
  return [start, start + duration];
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

// The caller's actual number from Vapi's payload (message.call.customer.number,
// with message.customer as a fallback across Vapi versions).
function extractVapiCallerNumber(raw: Record<string, unknown>): string | null {
  const msg = (raw as { message?: Record<string, unknown> }).message;
  if (!msg || typeof msg !== "object") return null;
  const call = (msg.call ?? {}) as Record<string, unknown>;
  const customer = (call.customer ?? msg.customer ?? {}) as Record<string, unknown>;
  const num = customer.number;
  return typeof num === "string" && num.trim() ? num.trim() : null;
}

// Last-10-digits comparison so "+15125550100", "1-512-555-0100" and
// "(512) 555-0100" all count as the same number.
function digitsOf(p: string): string {
  const d = p.replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
}

// Decide which phone number to store for the customer:
//   - Model gave a number that ISN'T the business's own number → trust it
//     (callers often want a different callback number than the one they
//     dialed from).
//   - Model gave nothing, or parroted the business's own line out of its
//     prompt → fall back to the real caller ID from Vapi.
function resolveCustomerPhone(
  supplied: string | undefined,
  callerNumber: string | null,
  businessPhone: string | null
): string | null {
  const s = supplied?.trim() || null;
  if (callerNumber) {
    if (!s) return callerNumber;
    if (businessPhone && digitsOf(s) === digitsOf(businessPhone)) return callerNumber;
  }
  return s;
}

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
    if (Number(h) > 23 || Number(m) > 59) return null; // "9:75" etc.
    return `${h.padStart(2, "0")}:${m}`;
  }
  // Try parsing "2pm", "2:30 PM"
  const match = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = match[2] ?? "00";
    if (h > 12 || Number(m) > 59) return null; // "13pm", "2:75pm"
    const ampm = match[3].toLowerCase();
    if (ampm === "pm" && h < 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${m}`;
  }
  return null;
}
