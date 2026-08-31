import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { checkWebhookSecret } from "@/lib/webhook-auth";

export const dynamic = "force-dynamic";

// GET /api/book-appointment/debug?business_id=...
//
// TEMPORARY diagnostic route — runs the EXACT query the business dashboard
// page runs, from inside the same deployment, and reports what comes back.
// Lives under /api/book-appointment so it shares the webhook-secret gate
// (the admin basic-auth wall doesn't apply here, the secret check does).
// Safe to leave, but fine to delete once the mystery is solved.
export async function GET(req: NextRequest) {
  if (!checkWebhookSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const businessId =
    url.searchParams.get("business_id") ??
    "11111111-1111-1111-1111-111111111111";

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("appointment_requests")
    .select(
      "id, customer_name, customer_phone, service, appointment_date, appointment_time, status, created_at"
    )
    .eq("business_id", businessId)
    .order("created_at", { ascending: false });

  let supabaseHost: string | null = null;
  try {
    supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    supabaseHost = null;
  }

  return NextResponse.json({
    now: new Date().toISOString(),
    supabaseHost,
    rowCount: data?.length ?? 0,
    rows: data ?? [],
    queryError: error?.message ?? null,
  });
}
