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
