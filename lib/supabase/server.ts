import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const FOTO_BUCKET = "odev-fotograflari";

let client: SupabaseClient | null = null;

/** Service role ile çalışan sunucu istemcisi. RLS'yi atlar; yalnızca sunucu kodunda kullanılır. */
export function supabaseAdmin(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı olmalı.");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
