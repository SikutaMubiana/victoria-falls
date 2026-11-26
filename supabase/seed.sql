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
