import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Business, Service, Faq, BusinessConfig } from "@/lib/types";

// GET /api/business/[id]/config
//
// Returns the full configuration bundle for one business: business row + its
// services + its FAQs. This is the endpoint Vapi/Retell should call (or that
// you can mirror into the agent's system prompt) so the AI knows how to
// behave for this client.
//
// TODO(Vapi/Retell): set this URL as the "knowledge base" or "config fetch"
// endpoint when wiring up an assistant. Add Authorization checks here before
// going to production — see WEBHOOK_SECRET in .env.local.example.
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin();

  const [bizRes, svcRes, faqRes] = await Promise.all([
    supabase.from("businesses").select("*").eq("id", params.id).maybeSingle(),
    supabase
      .from("services")
      .select("*")
      .eq("business_id", params.id)
      .order("created_at"),
    supabase
      .from("faqs")
      .select("*")
      .eq("business_id", params.id)
      .order("created_at"),
  ]);

  if (bizRes.error) {
    return NextResponse.json({ error: bizRes.error.message }, { status: 500 });
  }
  if (!bizRes.data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const config: BusinessConfig = {
    business: bizRes.data as Business,
    services: (svcRes.data ?? []) as Service[],
    faqs: (faqRes.data ?? []) as Faq[],
  };

  return NextResponse.json(config);
}
