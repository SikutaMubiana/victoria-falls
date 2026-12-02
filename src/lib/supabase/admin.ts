import { createClient } from "@supabase/supabase-js";
import {
  getPublicSupabaseRuntimeEnv,
  isServiceRoleConfigured,
} from "./config";

export function createAdminSupabaseClient() {
  const { url } = getPublicSupabaseRuntimeEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || !isServiceRoleConfigured()) {
    throw new Error(
      "Server-only SUPABASE_SERVICE_ROLE_KEY is required for admin auth operations."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
