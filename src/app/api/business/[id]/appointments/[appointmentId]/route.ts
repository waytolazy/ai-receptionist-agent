import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

const VALID_STATUSES = ["pending", "confirmed", "cancelled"] as const;
const EDITABLE = ["status", "appointment_date", "appointment_time", "notes"] as const;

// PUT /api/business/[id]/appointments/[appointmentId]
// Used by the dashboard to confirm/cancel/reset an appointment request that
// the AI logged during a call. The AI itself never calls this — it only
// creates requests via /api/book-appointment; a human decides the outcome.
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string; appointmentId: string } }
) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    "status" in body &&
    !VALID_STATUSES.includes(body.status as (typeof VALID_STATUSES)[number])
  ) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  for (const key of EDITABLE) if (key in body) update[key] = body[key];

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("appointment_requests")
    .update(update)
    .eq("id", params.appointmentId)
    .eq("business_id", params.id)
    .select("*")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}
