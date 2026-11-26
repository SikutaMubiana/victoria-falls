-- ==============================================================================
-- Migration 0004: Explicit Schema & Role Grants (enforced alongside RLS)
-- ==============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Public read-only table privileges for anon (strictly filtered by RLS policies)
grant select on
  public.categories,
  public.subcategories,
  public.businesses,
  public.listings,
  public.listing_media,
  public.listing_seasonal_prices,
  public.listing_availability,
  public.reviews,
  public.platform_settings
to anon;

-- Authenticated user privileges (strictly filtered by RLS policies per role/owner)
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

-- Ensure PostgREST reloads schema cache immediately
notify pgrst, 'reload schema';
