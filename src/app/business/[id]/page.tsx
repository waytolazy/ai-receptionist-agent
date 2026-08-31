import { notFound } from "next/navigation";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Business, Service, Faq, AppointmentRequest } from "@/lib/types";
import BusinessEditor from "./BusinessEditor";

// Triple-lock against stale reads: render on every request, never reuse a
// cached render, and never cache the underlying data fetches.
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

async function fetchAll(id: string): Promise<{
  business: Business | null;
  services: Service[];
  faqs: Faq[];
  appointments: AppointmentRequest[];
}> {
  const supabase = getSupabaseAdmin();

  const [bizRes, svcRes, faqRes, apptRes] = await Promise.all([
    supabase.from("businesses").select("*").eq("id", id).maybeSingle(),
    supabase.from("services").select("*").eq("business_id", id).order("created_at"),
    supabase.from("faqs").select("*").eq("business_id", id).order("created_at"),
    supabase
      .from("appointment_requests")
      .select("*")
      .eq("business_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return {
    business: (bizRes.data as Business) ?? null,
    services: (svcRes.data as Service[]) ?? [],
    faqs: (faqRes.data as Faq[]) ?? [],
    appointments: (apptRes.data as AppointmentRequest[]) ?? [],
  };
}

export default async function BusinessPage({
  params,
}: {
  params: { id: string };
}) {
  const { business, services, faqs, appointments } = await fetchAll(params.id);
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
        appointments={appointments}
      />
    </div>
  );
}
