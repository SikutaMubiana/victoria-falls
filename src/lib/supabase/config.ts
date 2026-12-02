export interface PublicSupabaseEnv {
  url?: string;
  anonKey?: string;
}

let browserSupabaseEnv: PublicSupabaseEnv | null = null;

export function setBrowserSupabaseEnv(env: PublicSupabaseEnv): void {
  if (typeof window === "undefined") {
    return;
  }
  browserSupabaseEnv = {
    url: env.url,
    anonKey: env.anonKey,
  };
}

export function getPublicSupabaseRuntimeEnv(): PublicSupabaseEnv {
  // Read dynamically from process.env on the server so Cloudflare Worker runtime
  // variables (wrangler.jsonc vars + dashboard runtime vars) take precedence over
  // stale or missing build-time NEXT_PUBLIC_* inlining.
  const runtimeEnv = process.env;
  const urlKey = "NEXT_PUBLIC_SUPABASE_URL";
  const anonKeyName = "NEXT_PUBLIC_SUPABASE_ANON_KEY";
  return {
    url: runtimeEnv[urlKey] || process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: runtimeEnv[anonKeyName] || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

function resolvePublicSupabaseEnv(): PublicSupabaseEnv {
  if (typeof window !== "undefined") {
    return {
      url: browserSupabaseEnv?.url || process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey:
        browserSupabaseEnv?.anonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    };
  }

  return getPublicSupabaseRuntimeEnv();
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = resolvePublicSupabaseEnv();
  return Boolean(
    url &&
      anonKey &&
      url.startsWith("https://") &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase-anon-key")
  );
}

export function isServiceRoleConfigured(): boolean {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    serviceKey && !serviceKey.includes("your-supabase-service-role-key")
  );
}

export function getSupabaseEnv() {
  const { url, anonKey } = resolvePublicSupabaseEnv();
  if (!url || !anonKey) {
    throw new Error(
      "Supabase environment variables are missing. Copy .env.example to .env.local and add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return { url, anonKey };
}
