# Victoria Falls & Livingstone Tourism Marketplace

A full-stack, multi-vendor tourism marketplace connecting international travellers with verified accommodation providers, tour operators, adventure companies, transport providers, restaurants, and independent local guides in Victoria Falls (*Mosi-oa-Tunya*) and Livingstone, Zambia.

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript, Server Actions, SSR Middleware)
- **Cloudflare Runtime:** Cloudflare Workers via `@opennextjs/cloudflare` (OpenNext) + Wrangler
- **Styling:** Tailwind CSS v4 with custom Victoria Falls & Livingstone design tokens
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Row Level Security (RLS)
- **File Storage:** Supabase Storage (`listing-media` public bucket, `verification-docs` private bucket)
- **Validation & Vouchers:** Zod (server + client validation), offline-scannable SVG QR booking passes

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```

3. **Apply PostgreSQL migrations & seed data:**
   Run `supabase/full_setup.sql` (or `supabase/migrations/0001` → `0005` + `supabase/seed.sql`) in your Supabase SQL Editor.

4. **Run locally:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Deploying to Cloudflare Workers

This project is pre-configured for **Cloudflare Workers** using **OpenNext** ([open-next.config.ts](open-next.config.ts) and [wrangler.jsonc](wrangler.jsonc)).

### Option A — Deploy via GitHub (Cloudflare Dashboard, Recommended)
1. Push your latest code to GitHub (`main` branch).
2. In the **Cloudflare Dashboard**, go to **Workers & Pages → Create → Import a repository** and select `SikutaMubiana/victoria-falls`.
3. Configure build settings:
   - **Build command:** `npm run build` (runs `opennextjs-cloudflare build`; `npx opennextjs-cloudflare build` or `npm run cf:build` are equivalent)
   - **Deploy command:** `npx opennextjs-cloudflare deploy` (or `npx wrangler deploy`, which automatically delegates to `opennextjs-cloudflare deploy`)
4. Add your **Build & Runtime Environment Variables** in Cloudflare:
   - `NEXT_PUBLIC_SUPABASE_URL` (Plain text)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Plain text)
   - `NEXT_PUBLIC_SITE_URL` (Your live Cloudflare URL, e.g. `https://victoria-falls.<subdomain>.workers.dev` or custom domain)
   - `SUPABASE_SERVICE_ROLE_KEY` (**Secret** — encrypted, server-only)
5. Update **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your live Cloudflare URL.
   - Add `https://<your-cloudflare-domain>/auth/callback` under **Redirect URLs**.

### Option B — Deploy via CLI (`wrangler`)
1. Authenticate Wrangler once:
   ```bash
   npx wrangler login
   ```
2. Set your production secrets on Cloudflare Workers:
   ```bash
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   ```
   *(And configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in Cloudflare Worker Settings → Variables and Secrets or `.env.production` before building.)*
3. Build and deploy:
   ```bash
   npm run cf:deploy
   ```
4. Preview the Cloudflare Worker locally before deploying:
   ```bash
   npm run cf:preview
   ```

---

## Preserved Legacy Reference

The original single-file prototype (`Index.html` and original image) is preserved untouched inside `legacy/` for full Git history continuity.
---

Deployment configuration refresh — December 2, 2026.

