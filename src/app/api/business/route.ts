import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

// POST /api/business — create a new business.
// Body: { name: string, industry?: string }
export async function POST(req: NextRequest) {
  let body: { name?: string; industry?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("businesses")
    .insert({
      name,
      industry: body.industry ?? null,
      // Sensible defaults so the editor isn't full of nulls on first load.
      ai_greeting: `Hi, thanks for calling ${name}! How can I help you today?`,
      ai_fallback_message:
        "I'm sorry, I didn't catch that. Let me transfer you to a team member.",
      business_hours: {},
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}

// GET /api/business — list all businesses.
export async function GET() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}
