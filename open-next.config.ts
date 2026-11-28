import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig({
  // Uses Cloudflare Workers runtime with nodejs_compat for full Next.js 15 App Router,
  // Server Actions, SSR middleware, and Supabase SSR support.
});

// Run Next.js build via `build:next` so `npm run build` can invoke
// `opennextjs-cloudflare build` (Cloudflare Workers Builds default) without recursion.
config.buildCommand = "npm run build:next";

export default config;
