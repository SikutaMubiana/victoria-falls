import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Uses Cloudflare Workers runtime with nodejs_compat for full Next.js 15 App Router,
  // Server Actions, SSR middleware, and Supabase SSR support.
});
