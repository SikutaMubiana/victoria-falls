# Victoria Falls & Livingstone Tourism Marketplace

A full-stack, multi-vendor tourism marketplace connecting international travellers with verified accommodation providers, tour operators, adventure companies, transport providers, restaurants, and independent local guides in Victoria Falls (*Mosi-oa-Tunya*) and Livingstone, Zambia.

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript, Server Actions, SSR Middleware)
- **Styling:** Tailwind CSS v4 with custom Victoria Falls & Livingstone design tokens
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Row Level Security (RLS)
- **File Storage:** Supabase Storage (`listing-media` public bucket, `verification-docs` private bucket)
- **Validation:** Zod (shared client + server-side validation)

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Supabase project URL and anon key:
   ```bash
   cp .env.example .env.local
   ```

3. **Apply PostgreSQL migrations & seed data:**
   Run the SQL files in order inside the Supabase SQL Editor (or via `supabase db push`):
   1. `supabase/migrations/0001_core_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_storage_buckets.sql`
   4. `supabase/seed.sql`

4. **Promote your first administrator (in Supabase SQL Editor):**
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-admin-email@example.com';
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

> **Demo Preview Mode:** If `.env.local` is not configured yet, public discovery pages (`/`, `/explore`, `/categories/[slug]`, `/listings/[slug]`) render clearly labelled **Demonstration Listings** while account, booking, provider, and admin screens prompt you to connect Supabase. No browser `localStorage` is ever used as a database.

## Preserved Legacy Reference

The original single-file prototype (`Index.html` and original image) is preserved untouched inside `legacy/` for full Git history continuity.
