import { notFound } from "next/navigation";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Business, Service, Faq } from "@/lib/types";
import BusinessEditor from "./BusinessEditor";

export const dynamic = "force-dynamic";

async function fetchAll(id: string): Promise<{
  business: Business | null;
  services: Service[];
  faqs: Faq[];
}> {
  const supabase = getSupabaseAdmin();

  const [bizRes, svcRes, faqRes] = await Promise.all([
    supabase.from("businesses").select("*").eq("id", id).maybeSingle(),
    supabase.from("services").select("*").eq("business_id", id).order("created_at"),
    supabase.from("faqs").select("*").eq("business_id", id).order("created_at"),
  ]);

  return {
    business: (bizRes.data as Business) ?? null,
    services: (svcRes.data as Service[]) ?? [],
    faqs: (faqRes.data as Faq[]) ?? [],
  };
}

export default async function BusinessPage({
  params,
}: {
  params: { id: string };
}) {
  const { business, services, faqs } = await fetchAll(params.id);
  if (!business) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-sm text-gray-500 hover:underline">
            ← Back to dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">{business.name}</h1>
        </div>
        <Link
          href={`/api/business/${business.id}/config`}
          className="btn-secondary"
          target="_blank"
        >
          View config JSON
        </Link>
      </div>

      <BusinessEditor
        business={business}
        services={services}
        faqs={faqs}
      />
    </div>
  );
}
