import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let adminClient: SupabaseClient | null | undefined;
let warnedMisconfiguredKey = false;

/**
 * Accept service role / secret keys only — not anon or publishable keys
 * (those cannot insert when RLS is enabled).
 */
export function isValidSupabaseServiceKey(key: string): boolean {
  const k = key.trim();
  if (!k) return false;
  if (k.startsWith("sb_publishable_")) return false;
  if (/publishable/i.test(k)) return false;
  if (k.startsWith("eyJ")) return true;
  if (k.startsWith("sb_secret_")) return true;
  return k.length > 40;
}

function warnMisconfiguredSupabaseKey(): void {
  if (warnedMisconfiguredKey) return;
  warnedMisconfiguredKey = true;
  console.error(
    "[Supabase] SUPABASE_SERVICE_ROLE_KEY looks like a publishable/anon key. " +
      "In Supabase → Project Settings → API, copy the secret service_role key " +
      "(JWT eyJ… or sb_secret_…). Leads will save to data/leads.jsonl until fixed.",
  );
}

/** Server-only Supabase client (service role). Returns null when env is not configured. */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (adminClient !== undefined) return adminClient;

  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    adminClient = null;
    return null;
  }

  if (!isValidSupabaseServiceKey(serviceKey)) {
    warnMisconfiguredSupabaseKey();
    adminClient = null;
    return null;
  }

  adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

export function isSupabaseLeadStorageEnabled(): boolean {
  return getSupabaseAdmin() !== null;
}