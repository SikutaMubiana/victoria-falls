"use client";

import type { ReactNode } from "react";
import { setBrowserSupabaseEnv } from "@/lib/supabase/config";

interface SupabaseConfigProviderProps {
  url?: string;
  anonKey?: string;
  children: ReactNode;
}

export function SupabaseConfigProvider({
  url,
  anonKey,
  children,
}: SupabaseConfigProviderProps) {
  // Populate public NEXT_PUBLIC_* Supabase config synchronously in the browser
  // before children hydrate so client auth pages match Cloudflare Worker runtime
  // environment variables even when build-time inlining is unavailable or stale.
  setBrowserSupabaseEnv({ url, anonKey });

  return <>{children}</>;
}
