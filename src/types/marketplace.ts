export type UserRole = "tourist" | "provider" | "admin";
export type VerificationStatus =
  | "pending"
  | "under_review"
  | "verified"
  | "rejected"
  | "suspended";
export type ListingStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "archived";
export type PricingUnit = "per_person" | "per_night" | "per_group" | "flat";
export type RateTier = "international" | "resident";
export type DisplayCurrency = "USD" | "ZMW" | "ZAR" | "GBP" | "EUR";
export type BookingStatus =
  | "pending"
  | "confirmed"
  | "declined"
  | "cancelled"
  | "completed";
export type PaymentStatus = "unpaid" | "pending_payment" | "paid" | "refunded";
export type ModerationStatus = "published" | "flagged" | "hidden";
export type RequestStatus = "pending" | "approved" | "rejected";
export type ComplaintStatus = "open" | "investigating" | "resolved" | "dismissed";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  country: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon_name: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  subcategories?: Subcategory[];
}

export interface Business {
  id: string;
  owner_id: string;
  business_name: string;
  slug: string;
  tagline: string;
  description: string;
  business_type: string;
  registration_number: string | null;
  tax_pin: string | null;
  contact_email: string;
  contact_phone: string;
  website_url: string | null;
  address: string;
  city: string;
  country: string;
  logo_url: string | null;
  cover_url: string | null;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  verified_at: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListingMedia {
  id: string;
  listing_id: string;
  url: string;
  storage_path: string | null;
  alt_text: string;
  is_cover: boolean;
  sort_order: number;
}

export interface SeasonalPrice {
  id: string;
  listing_id: string;
  label: string;
  start_date: string;
  end_date: string;
  discount_percent: number | null;
  override_price: number | null;
  is_active: boolean;
}

export interface AvailabilitySlot {
  id: string;
  listing_id: string;
  available_date: string;
  total_slots: number;
  booked_slots: number;
  is_blocked: boolean;
  custom_price: number | null;
}

export interface Listing {
  id: string;
  business_id: string;
  category_id: string;
  subcategory_id: string | null;
  slug: string;
  title: string;
  summary: string;
  description: string;
  pricing_unit: PricingUnit;
  base_price: number;
  resident_price?: number | null;
  currency: string;
  min_guests: number;
  max_guests: number;
  duration_label: string | null;
  location_area: string;
  meeting_point: string | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  cancellation_policy: string;
  status: ListingStatus;
  moderation_notes: string | null;
  is_featured: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  // Hydrated joins
  business?: Pick<
    Business,
    "id" | "business_name" | "slug" | "verification_status" | "city" | "is_demo"
  >;
  category?: Pick<Category, "id" | "slug" | "name">;
  subcategory?: Pick<Subcategory, "id" | "slug" | "name"> | null;
  media?: ListingMedia[];
  seasonal_prices?: SeasonalPrice[];
  availability?: AvailabilitySlot[];
  average_rating?: number | null;
  review_count?: number;
}

export interface Booking {
  id: string;
  booking_reference: string;
  tourist_id: string;
  listing_id: string;
  business_id: string;
  start_date: string;
  end_date: string | null;
  quantity: number;
  nights: number;
  unit_price: number;
  rate_tier?: RateTier;
  discount_amount: number;
  subtotal: number;
  commission_rate: number;
  commission_amount: number;
  provider_payout: number;
  total_price: number;
  currency: string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  special_requests: string | null;
  provider_response_note: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  listing?: Pick<Listing, "id" | "slug" | "title" | "pricing_unit" | "location_area">;
  business?: Pick<Business, "id" | "business_name" | "contact_phone">;
}

export interface Review {
  id: string;
  booking_id: string;
  listing_id: string;
  tourist_id: string;
  rating: number;
  title: string;
  comment: string;
  moderation_status: ModerationStatus;
  created_at: string;
  author_name?: string;
}

export interface Itinerary {
  id: string;
  user_id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  notes: string;
  created_at: string;
  items?: ItineraryItem[];
}

export interface ItineraryItem {
  id: string;
  itinerary_id: string;
  listing_id: string | null;
  day_number: number;
  scheduled_time: string | null;
  custom_title: string;
  notes: string;
  sort_order: number;
  listing?: Pick<Listing, "id" | "slug" | "title" | "location_area"> | null;
}
