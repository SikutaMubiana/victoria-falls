-- ==============================================================================
-- Migration 0001: Core Marketplace Schema for Victoria Falls & Livingstone
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- Enums
-- ------------------------------------------------------------------------------
create type public.user_role as enum ('tourist', 'provider', 'admin');
create type public.verification_status as enum ('pending', 'under_review', 'verified', 'rejected', 'suspended');
create type public.listing_status as enum ('draft', 'pending_review', 'published', 'rejected', 'archived');
create type public.pricing_unit as enum ('per_person', 'per_night', 'per_group', 'flat');
create type public.booking_status as enum ('pending', 'confirmed', 'declined', 'cancelled', 'completed');
create type public.payment_status as enum ('unpaid', 'pending_payment', 'paid', 'refunded');
create type public.moderation_status as enum ('published', 'flagged', 'hidden');
create type public.request_status as enum ('pending', 'approved', 'rejected');
create type public.complaint_status as enum ('open', 'investigating', 'resolved', 'dismissed');

-- ------------------------------------------------------------------------------
-- Utility Trigger: updated_at
-- ------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 1. Profiles (extends auth.users)
-- ------------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  country text,
  avatar_url text,
  role public.user_role not null default 'tourist',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_profiles_role on public.profiles(role);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role public.user_role := 'tourist';
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'tourist');
  -- Only allow tourist or provider self-registration; admin must be granted by an existing admin
  if requested_role = 'provider' then
    safe_role := 'provider';
  end if;

  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone',
    safe_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 2. Service Categories, Subcategories & Provider Category Proposals
-- ------------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  icon_name text not null default 'compass',
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  unique (category_id, name)
);

create index idx_subcategories_category on public.subcategories(category_id);

create table public.category_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  parent_category_id uuid references public.categories(id) on delete set null,
  proposed_name text not null,
  justification text not null,
  status public.request_status not null default 'pending',
  admin_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- ------------------------------------------------------------------------------
-- 3. Service Providers (Businesses & Verification Documents)
-- ------------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null,
  slug text not null unique,
  tagline text not null default '',
  description text not null default '',
  business_type text not null default 'company', -- company | independent_guide | lodge | operator
  registration_number text, -- PACRA / ZTA tourism license number
  tax_pin text,
  contact_email text not null,
  contact_phone text not null,
  website_url text,
  address text not null default 'Livingstone, Zambia',
  city text not null default 'Livingstone',
  country text not null default 'Zambia',
  logo_url text,
  cover_url text,
  verification_status public.verification_status not null default 'pending',
  verification_notes text,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_businesses_verification on public.businesses(verification_status);

create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

create table public.business_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  document_type text not null, -- zta_license | pacra_cert | id_document | insurance
  file_name text not null,
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  uploaded_at timestamptz not null default timezone('utc', now())
);

create index idx_business_documents_business on public.business_documents(business_id);

-- ------------------------------------------------------------------------------
-- 4. Service Listings, Media, Seasonal Pricing & Availability
-- ------------------------------------------------------------------------------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  slug text not null unique,
  title text not null,
  summary text not null,
  description text not null,
  pricing_unit public.pricing_unit not null default 'per_person',
  base_price numeric(10, 2) not null check (base_price >= 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  min_guests integer not null default 1 check (min_guests >= 1),
  max_guests integer not null default 12 check (max_guests >= min_guests),
  duration_label text,
  location_area text not null default 'Livingstone & Victoria Falls',
  meeting_point text,
  highlights text[] not null default '{}',
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  cancellation_policy text not null default 'Free cancellation up to 48 hours before the scheduled date.',
  status public.listing_status not null default 'pending_review',
  moderation_notes text,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_listings_business on public.listings(business_id);
create index idx_listings_category on public.listings(category_id);
create index idx_listings_subcategory on public.listings(subcategory_id);
create index idx_listings_status on public.listings(status);
create index idx_listings_price on public.listings(base_price);

create trigger trg_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

create table public.listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  url text not null,
  storage_path text,
  alt_text text not null default '',
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_listing_media_listing on public.listing_media(listing_id);

create table public.listing_seasonal_prices (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  label text not null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  discount_percent numeric(5, 2) check (discount_percent is null or (discount_percent >= 0 and discount_percent <= 90)),
  override_price numeric(10, 2) check (override_price is null or override_price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  check (discount_percent is not null or override_price is not null)
);

create index idx_seasonal_prices_listing on public.listing_seasonal_prices(listing_id, start_date, end_date);

create table public.listing_availability (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  available_date date not null,
  total_slots integer not null default 10 check (total_slots >= 0),
  booked_slots integer not null default 0 check (booked_slots >= 0),
  is_blocked boolean not null default false,
  custom_price numeric(10, 2) check (custom_price is null or custom_price >= 0),
  unique (listing_id, available_date)
);

create index idx_availability_listing_date on public.listing_availability(listing_id, available_date);

-- ------------------------------------------------------------------------------
-- 5. Bookings
-- ------------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  tourist_id uuid not null references public.profiles(id) on delete restrict,
  listing_id uuid not null references public.listings(id) on delete restrict,
  business_id uuid not null references public.businesses(id) on delete restrict,
  start_date date not null,
  end_date date,
  quantity integer not null check (quantity >= 1),
  nights integer not null default 1 check (nights >= 1),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  discount_amount numeric(10, 2) not null default 0 check (discount_amount >= 0),
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  commission_rate numeric(5, 2) not null default 10.00 check (commission_rate >= 0 and commission_rate <= 50),
  commission_amount numeric(10, 2) not null default 0 check (commission_amount >= 0),
  provider_payout numeric(10, 2) not null default 0 check (provider_payout >= 0),
  total_price numeric(10, 2) not null check (total_price >= 0),
  currency text not null default 'USD',
  status public.booking_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  guest_name text not null,
  guest_email text not null,
  guest_phone text not null,
  special_requests text,
  provider_response_note text,
  cancelled_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_date is null or end_date >= start_date)
);

create index idx_bookings_tourist on public.bookings(tourist_id);
create index idx_bookings_business on public.bookings(business_id);
create index idx_bookings_listing on public.bookings(listing_id);
create index idx_bookings_status on public.bookings(status);
create index idx_bookings_start_date on public.bookings(start_date);

create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

create or replace function public.generate_booking_reference()
returns trigger
language plpgsql
as $$
begin
  if new.booking_reference is null or new.booking_reference = '' then
    new.booking_reference := 'VF-' || to_char(timezone('utc', now()), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  end if;
  return new;
end;
$$;

create trigger trg_bookings_reference
  before insert on public.bookings
  for each row execute function public.generate_booking_reference();

-- ------------------------------------------------------------------------------
-- 6. Verified Reviews, Wishlists, Itineraries, Messages, Notifications, Complaints
-- ------------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  tourist_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  comment text not null,
  moderation_status public.moderation_status not null default 'published',
  moderation_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_reviews_listing on public.reviews(listing_id);

create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, listing_id)
);

create index idx_wishlists_user on public.wishlists(user_id);

create table public.itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  start_date date,
  end_date date,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create index idx_itineraries_user on public.itineraries(user_id);

create trigger trg_itineraries_updated_at
  before update on public.itineraries
  for each row execute function public.set_updated_at();

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references public.itineraries(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  day_number integer not null default 1 check (day_number >= 1),
  scheduled_time text,
  custom_title text not null,
  notes text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_itinerary_items_itinerary on public.itinerary_items(itinerary_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_messages_booking on public.messages(booking_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_notifications_user on public.notifications(user_id, is_read);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  business_id uuid references public.businesses(id) on delete set null,
  subject text not null,
  description text not null,
  status public.complaint_status not null default 'open',
  resolution_notes text,
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 7. Platform Settings & Admin Audit Logs
-- ------------------------------------------------------------------------------
create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_audit_logs_created on public.audit_logs(created_at desc);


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


-- ==============================================================================
-- Migration 0003: Supabase Storage Buckets & Access Policies
-- ==============================================================================

-- Public bucket for service listing photos and business logos/covers
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-media',
  'listing-media',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Private bucket for provider business registration & tourism license documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-docs',
  'verification-docs',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- Storage RLS for listing-media (folder convention: {user_id}/{filename})
create policy "Public can view listing media"
  on storage.objects for select
  using (bucket_id = 'listing-media');

create policy "Authenticated users upload listing media to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own listing media or admins delete any"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-media'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- Storage RLS for verification-docs (private: owner + admins only)
create policy "Owners and admins view verification docs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy "Providers upload verification docs to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners and admins delete verification docs"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );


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


-- ==============================================================================
-- Seed Data: Victoria Falls & Livingstone Service Categories, Subcategories,
-- and Platform Default Settings
-- ==============================================================================

insert into public.platform_settings (key, value, description) values
  ('commission_rate', '10'::jsonb, 'Default platform commission percentage on confirmed bookings'),
  ('default_currency', '"USD"'::jsonb, 'Primary display currency for international visitors'),
  ('support_email', '"support@victoriafalls.com"'::jsonb, 'Marketplace customer support email'),
  ('support_phone', '"+260 97 123 4567"'::jsonb, 'Marketplace customer support phone'),
  ('require_listing_approval', 'true'::jsonb, 'Require administrator approval before new provider listings go live')
on conflict (key) do nothing;

-- 7 Core Marketplace Categories
insert into public.categories (slug, name, description, icon_name, image_url, sort_order) values
  ('accommodation', 'Accommodation', 'Hotels, riverside lodges, boutique guesthouses, backpacker hostels, villas, and Zambezi campsites across Livingstone.', 'bed', '/images/cat-accommodation.jpg', 1),
  ('adventure', 'Adventure & Adrenaline', 'Bungee jumping, Batoka Gorge white-water rafting, ziplining, gorge swings, and scenic helicopter flights over the Falls.', 'zap', '/images/cat-adventure.jpg', 2),
  ('tours', 'Tours & Excursions', 'Victoria Falls guided walks, Devil''s Pool experiences, Zambezi sunset cruises, Mosi-oa-Tunya game drives, and Chobe safaris.', 'compass', '/images/cat-tours.jpg', 3),
  ('transport', 'Transport & Transfers', 'Harry Mwanga Nkumbula airport transfers, licensed taxis, 4x4 car rentals, private drivers, border shuttles, and parking.', 'car', '/images/hero-victoria-falls.jpg', 4),
  ('dining', 'Dining & Nightlife', 'Zambezi riverside restaurants, specialty cafes, sundowner bars, private bush catering, and Livingstone nightlife.', 'utensils', '/images/cat-dining.jpg', 5),
  ('guides-culture', 'Guides & Cultural Experiences', 'Certified local tour guides, wildlife and travel photographers, village visits, museum walks, and artisan workshops.', 'camera', '/images/cat-culture.jpg', 6),
  ('visitor-services', 'Visitor Services & Wellness', 'Curio & souvenir markets, licensed travel agencies, riverside wellness spas, and practical visitor support services.', 'sparkles', '/images/cat-accommodation.jpg', 7)
on conflict (slug) do nothing;

-- Subcategories for every core vertical
with cat as (select id, slug from public.categories)
insert into public.subcategories (category_id, slug, name, sort_order)
select c.id, s.slug, s.name, s.sort_order
from (values
  -- Accommodation
  ('accommodation', 'hotels', 'Hotels', 1),
  ('accommodation', 'resorts', 'Resorts', 2),
  ('accommodation', 'lodges', 'Lodges', 3),
  ('accommodation', 'guesthouses', 'Guesthouses', 4),
  ('accommodation', 'hostels', 'Hostels', 5),
  ('accommodation', 'apartments', 'Apartments', 6),
  ('accommodation', 'villas', 'Villas', 7),
  ('accommodation', 'campsites', 'Campsites', 8),
  -- Adventure
  ('adventure', 'bungee-jumping', 'Bungee Jumping', 1),
  ('adventure', 'white-water-rafting', 'White-Water Rafting', 2),
  ('adventure', 'ziplining', 'Ziplining', 3),
  ('adventure', 'gorge-swinging', 'Gorge Swinging', 4),
  ('adventure', 'helicopter-flights', 'Helicopter Flights', 5),
  -- Tours
  ('tours', 'victoria-falls-guided-tours', 'Victoria Falls Guided Tours', 1),
  ('tours', 'devils-pool', 'Devil''s Pool', 2),
  ('tours', 'sunset-cruises', 'Sunset Cruises', 3),
  ('tours', 'game-drives', 'Game Drives', 4),
  ('tours', 'chobe-excursions', 'Chobe Excursions', 5),
  -- Transport
  ('transport', 'airport-transfers', 'Airport Transfers', 1),
  ('transport', 'taxis', 'Taxis', 2),
  ('transport', 'car-rentals', 'Car Rentals', 3),
  ('transport', 'private-drivers', 'Private Drivers', 4),
  ('transport', 'shuttles', 'Shuttles', 5),
  ('transport', 'parking', 'Parking', 6),
  -- Dining
  ('dining', 'restaurants', 'Restaurants', 1),
  ('dining', 'cafes', 'Cafes', 2),
  ('dining', 'bars', 'Bars', 3),
  ('dining', 'catering', 'Catering', 4),
  ('dining', 'nightlife', 'Nightlife', 5),
  -- Guides & Culture
  ('guides-culture', 'professional-tour-guides', 'Professional Tour Guides', 1),
  ('guides-culture', 'photographers', 'Photographers', 2),
  ('guides-culture', 'cultural-experiences', 'Cultural Experiences', 3),
  -- Visitor Services
  ('visitor-services', 'souvenir-shops', 'Souvenir Shops', 1),
  ('visitor-services', 'travel-agencies', 'Travel Agencies', 2),
  ('visitor-services', 'wellness', 'Wellness & Spa', 3),
  ('visitor-services', 'other-visitor-services', 'Other Visitor Services', 4)
) as s(cat_slug, slug, name, sort_order)
join cat c on c.slug = s.cat_slug
on conflict (slug) do nothing;
