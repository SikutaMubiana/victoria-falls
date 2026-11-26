-- ==============================================================================
-- Migration 0005: Zambian Resident / SADC Pricing Tiers
-- ==============================================================================

alter table public.listings
  add column if not exists resident_price numeric(10, 2)
  check (resident_price is null or resident_price >= 0);

alter table public.bookings
  add column if not exists rate_tier text not null default 'international'
  check (rate_tier in ('international', 'resident'));

notify pgrst, 'reload schema';
