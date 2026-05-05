import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

// POST /api/business/[id]/services — add a new service to a business.
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  let body: {
    name?: string;
    description?: string | null;
    price_cents?: number | null;
    duration_minutes?: number | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.name || !body.name.trim()) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("services")
    .insert({
      business_id: params.id,
      name: body.name.trim(),
      description: body.description ?? null,
      price_cents: body.price_cents ?? null,
      duration_minutes: body.duration_minutes ?? null,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
