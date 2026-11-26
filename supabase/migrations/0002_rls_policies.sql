-- ==============================================================================
-- Migration 0002: Row Level Security (RLS) Policies & Security Helpers
-- ==============================================================================

-- Helper functions executed with definer privileges to avoid recursive RLS lookups
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function public.owns_business(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.businesses
    where id = target_business_id
      and owner_id = auth.uid()
  );
$$;

create or replace function public.owns_listing(target_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.listings l
    join public.businesses b on b.id = l.business_id
    where l.id = target_listing_id
      and b.owner_id = auth.uid()
  );
$$;

-- Enable RLS across all tables
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.category_requests enable row level security;
alter table public.businesses enable row level security;
alter table public.business_documents enable row level security;
alter table public.listings enable row level security;
alter table public.listing_media enable row level security;
alter table public.listing_seasonal_prices enable row level security;
alter table public.listing_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;
alter table public.itineraries enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.complaints enable row level security;
alter table public.platform_settings enable row level security;
alter table public.audit_logs enable row level security;

-- ------------------------------------------------------------------------------
-- Profiles
-- ------------------------------------------------------------------------------
create policy "Users can view own profile or admins view all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and is_active = (select p.is_active from public.profiles p where p.id = auth.uid())
  );

create policy "Admins can update any profile"
  on public.profiles for update
  using (public.is_admin());

-- ------------------------------------------------------------------------------
-- Categories, Subcategories & Category Requests
-- ------------------------------------------------------------------------------
create policy "Anyone can view active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Anyone can view active subcategories"
  on public.subcategories for select
  using (is_active = true or public.is_admin());

create policy "Admins manage subcategories"
  on public.subcategories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Providers view own category requests, admins view all"
  on public.category_requests for select
  using (requester_id = auth.uid() or public.is_admin());

create policy "Authenticated providers submit category requests"
  on public.category_requests for insert
  with check (requester_id = auth.uid());

create policy "Admins review category requests"
  on public.category_requests for update
  using (public.is_admin());

-- ------------------------------------------------------------------------------
-- Businesses & Verification Documents
-- ------------------------------------------------------------------------------
create policy "Public views verified or demo businesses, owners view own, admins view all"
  on public.businesses for select
  using (
    verification_status = 'verified'
    or is_demo = true
    or owner_id = auth.uid()
    or public.is_admin()
  );

create policy "Providers create their own business"
  on public.businesses for insert
  with check (
    owner_id = auth.uid()
    and verification_status = 'pending'
    and is_demo = false
  );

create policy "Providers update own business non-verification fields"
  on public.businesses for update
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and verification_status = (select b.verification_status from public.businesses b where b.id = businesses.id)
    and is_demo = (select b.is_demo from public.businesses b where b.id = businesses.id)
  );

create policy "Admins manage all businesses"
  on public.businesses for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Owners and admins view business documents"
  on public.business_documents for select
  using (public.owns_business(business_id) or public.is_admin());

create policy "Owners upload business documents"
  on public.business_documents for insert
  with check (public.owns_business(business_id));

create policy "Owners and admins delete business documents"
  on public.business_documents for delete
  using (public.owns_business(business_id) or public.is_admin());

-- ------------------------------------------------------------------------------
-- Listings, Media, Seasonal Prices & Availability
-- ------------------------------------------------------------------------------
create policy "Public views published listings, owners view own, admins view all"
  on public.listings for select
  using (
    status = 'published'
    or public.owns_business(business_id)
    or public.is_admin()
  );

create policy "Providers insert listings for own business"
  on public.listings for insert
  with check (
    public.owns_business(business_id)
    and status in ('draft', 'pending_review')
    and is_demo = false
  );

create policy "Providers update own listings"
  on public.listings for update
  using (public.owns_business(business_id))
  with check (
    public.owns_business(business_id)
    and is_demo = false
  );

create policy "Providers delete own draft listings"
  on public.listings for delete
  using (public.owns_business(business_id) and status in ('draft', 'rejected'));

create policy "Admins manage all listings"
  on public.listings for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public views listing media for visible listings"
  on public.listing_media for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_media.listing_id
        and (l.status = 'published' or public.owns_business(l.business_id) or public.is_admin())
    )
  );

create policy "Providers manage own listing media"
  on public.listing_media for all
  using (public.owns_listing(listing_id) or public.is_admin())
  with check (public.owns_listing(listing_id) or public.is_admin());

create policy "Public views seasonal prices for visible listings"
  on public.listing_seasonal_prices for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_seasonal_prices.listing_id
        and (l.status = 'published' or public.owns_business(l.business_id) or public.is_admin())
    )
  );

create policy "Providers manage own seasonal prices"
  on public.listing_seasonal_prices for all
  using (public.owns_listing(listing_id) or public.is_admin())
  with check (public.owns_listing(listing_id) or public.is_admin());

create policy "Public views availability for visible listings"
  on public.listing_availability for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_availability.listing_id
        and (l.status = 'published' or public.owns_business(l.business_id) or public.is_admin())
    )
  );

create policy "Providers manage own availability"
  on public.listing_availability for all
  using (public.owns_listing(listing_id) or public.is_admin())
  with check (public.owns_listing(listing_id) or public.is_admin());

-- ------------------------------------------------------------------------------
-- Bookings
-- ------------------------------------------------------------------------------
create policy "Tourists view own bookings, providers view business bookings, admins view all"
  on public.bookings for select
  using (
    tourist_id = auth.uid()
    or public.owns_business(business_id)
    or public.is_admin()
  );

create policy "Authenticated tourists create bookings for themselves"
  on public.bookings for insert
  with check (tourist_id = auth.uid());

create policy "Tourists can cancel own pending/confirmed bookings"
  on public.bookings for update
  using (tourist_id = auth.uid() and status in ('pending', 'confirmed'))
  with check (tourist_id = auth.uid() and status = 'cancelled');

create policy "Providers update status of own business bookings"
  on public.bookings for update
  using (public.owns_business(business_id))
  with check (public.owns_business(business_id));

create policy "Admins manage all bookings"
  on public.bookings for all
  using (public.is_admin())
  with check (public.is_admin());

-- ------------------------------------------------------------------------------
-- Verified Reviews
-- ------------------------------------------------------------------------------
create policy "Public views published reviews"
  on public.reviews for select
  using (moderation_status = 'published' or tourist_id = auth.uid() or public.is_admin());

create policy "Tourists write verified reviews for own confirmed or completed bookings"
  on public.reviews for insert
  with check (
    tourist_id = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = reviews.booking_id
        and b.tourist_id = auth.uid()
        and b.listing_id = reviews.listing_id
        and b.status in ('confirmed', 'completed')
    )
  );

create policy "Admins moderate reviews"
  on public.reviews for update
  using (public.is_admin());

-- ------------------------------------------------------------------------------
-- Wishlists & Itineraries
-- ------------------------------------------------------------------------------
create policy "Users manage own wishlists"
  on public.wishlists for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage own itineraries"
  on public.itineraries for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage items in own itineraries"
  on public.itinerary_items for all
  using (
    exists (
      select 1 from public.itineraries i
      where i.id = itinerary_items.itinerary_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.itineraries i
      where i.id = itinerary_items.itinerary_id
        and i.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------------------------
-- Messages, Notifications, Complaints, Settings, Audit Logs
-- ------------------------------------------------------------------------------
create policy "Booking participants and admins view messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.bookings b
      where b.id = messages.booking_id
        and (b.tourist_id = auth.uid() or public.owns_business(b.business_id))
    )
    or public.is_admin()
  );

create policy "Booking participants send messages"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = messages.booking_id
        and (b.tourist_id = auth.uid() or public.owns_business(b.business_id))
    )
  );

create policy "Users view and mark own notifications"
  on public.notifications for select
  using (user_id = auth.uid() or public.is_admin());

create policy "Users update own notifications"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users file complaints and view own, admins manage all"
  on public.complaints for select
  using (reporter_id = auth.uid() or public.is_admin());

create policy "Authenticated users create complaints"
  on public.complaints for insert
  with check (reporter_id = auth.uid());

create policy "Admins update complaints"
  on public.complaints for update
  using (public.is_admin());

create policy "Public reads platform settings, admins manage them"
  on public.platform_settings for select
  using (true);

create policy "Admins manage platform settings"
  on public.platform_settings for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins view and insert audit logs"
  on public.audit_logs for select
  using (public.is_admin());

create policy "Admins insert audit logs"
  on public.audit_logs for insert
  with check (public.is_admin());
