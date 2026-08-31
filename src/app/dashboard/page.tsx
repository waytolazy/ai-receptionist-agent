import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Business } from "@/lib/types";
import NewBusinessForm from "./NewBusinessForm";

// Server component — fetches the business list with the service-role key.
// No auth in v1; if you add auth later, swap to a per-user query.
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

async function fetchBusinesses(): Promise<Business[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch businesses", error);
    return [];
  }
  return (data ?? []) as Business[];
}

export default async function DashboardPage() {
  const businesses = await fetchBusinesses();

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">Businesses</h1>
        <p className="text-sm text-gray-600">
          One row per AI receptionist client. Click a business to edit its config.
        </p>
      </div>

      <section className="card">
        <h2 className="mb-4 text-lg font-medium">Add a new business</h2>
        <NewBusinessForm />
      </section>

      <section className="card">
        <h2 className="mb-4 text-lg font-medium">All businesses</h2>
        {businesses.length === 0 ? (
          <p className="text-sm text-gray-600">No businesses yet. Add one above.</p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {businesses.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <Link
                    href={`/business/${b.id}`}
                    className="text-base font-medium text-brand-700 hover:underline"
                  >
                    {b.name}
                  </Link>
                  <div className="text-sm text-gray-500">
                    {b.industry ?? "—"}
                    {b.receptionist_phone ? ` · ${b.receptionist_phone}` : ""}
                  </div>
                </div>
                <Link
                  href={`/business/${b.id}`}
                  className="btn-secondary"
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
