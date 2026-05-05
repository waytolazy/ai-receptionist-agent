import { createClient, SupabaseClient } from "@supabase/supabase-js";

// We expose two clients:
//   - getSupabaseAdmin()  — uses the service-role key. Server-only. Bypasses RLS.
//   - getSupabaseAnon()   — uses the anon key. Safe to call from server components.
//
// We intentionally do NOT expose a browser client here, because v1 has no auth
// and all writes go through API routes. If you add auth later, create a
// `createClientComponentClient` helper.

let adminSingleton: SupabaseClient | null = null;
let anonSingleton: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (adminSingleton) return adminSingleton;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars"
    );
  }
  adminSingleton = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminSingleton;
}

export function getSupabaseAnon(): SupabaseClient {
  if (anonSingleton) return anonSingleton;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY env vars"
    );
  }
  anonSingleton = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return anonSingleton;
}
