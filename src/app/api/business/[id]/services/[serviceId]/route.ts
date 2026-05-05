import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

const EDITABLE = ["name", "description", "price_cents", "duration_minutes"] as const;

// PUT /api/business/[id]/services/[serviceId]
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string; serviceId: string } }
) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const update: Record<string, unknown> = {};
  for (const key of EDITABLE) if (key in body) update[key] = body[key];

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("services")
    .update(update)
    .eq("id", params.serviceId)
    .eq("business_id", params.id)
    .select("*")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

// DELETE /api/business/[id]/services/[serviceId]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; serviceId: string } }
) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", params.serviceId)
    .eq("business_id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
