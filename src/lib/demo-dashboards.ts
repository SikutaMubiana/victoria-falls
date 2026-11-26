import { DEMO_CATEGORIES, DEMO_LISTINGS } from "@/lib/demo-catalog";

/**
 * Clearly labelled demonstration records used ONLY when Supabase is not yet
 * connected in `.env.local`, so all three dashboards (User, Provider, Admin)
 * can be reviewed visually and structurally before database credentials are added.
 */

export const DEMO_USER_PROFILE = {
  id: "demo-user-001",
  email: "traveller.demo@example.com",
  full_name: "Demo Traveller",
  phone: "+260 97 000 0001",
  country: "United Kingdom (Demo)",
  avatar_url: null,
  role: "tourist" as const,
  is_active: true,
  created_at: "2026-10-01T10:00:00Z",
  updated_at: "2026-10-01T10:00:00Z",
};

export const DEMO_BOOKINGS = [
  {
    id: "demo-booking-001",
    booking_reference: "VF-DEMO-2601",
    tourist_id: "demo-user-001",
    listing_id: DEMO_LISTINGS[0].id,
    business_id: DEMO_LISTINGS[0].business_id,
    start_date: "2026-12-14",
    end_date: null,
    quantity: 2,
    nights: 1,
    unit_price: 27,
    discount_amount: 6,
    subtotal: 54,
    commission_rate: 10,
    commission_amount: 5.4,
    provider_payout: 48.6,
    total_price: 54,
    currency: "USD",
    status: "confirmed" as const,
    payment_status: "unpaid" as const,
    guest_name: "Demo Traveller",
    guest_email: "traveller.demo@example.com",
    guest_phone: "+260 97 000 0001",
    special_requests: "Morning pickup from central Livingstone lodge (Demo request).",
    provider_response_note:
      "Confirmed for 08:30 departure. Guide will meet you at reception. (Demo note)",
    created_at: "2026-11-20T09:15:00Z",
    listing: {
      id: DEMO_LISTINGS[0].id,
      slug: DEMO_LISTINGS[0].slug,
      title: DEMO_LISTINGS[0].title,
      location_area: DEMO_LISTINGS[0].location_area,
    },
    business: {
      business_name: "Demo Zambezi Heritage Tours",
      contact_phone: "+260 97 000 1000",
    },
    messages: [
      {
        id: "demo-msg-1",
        sender_id: "demo-user-001",
        body: "Hello! Are rain ponchos included for December? (Demo message)",
        created_at: "2026-11-20T09:30:00Z",
      },
      {
        id: "demo-msg-2",
        sender_id: "demo-provider-001",
        body: "Yes, complimentary ponchos and bottled water are included. (Demo reply)",
        created_at: "2026-11-20T10:05:00Z",
      },
    ],
    reviews: [],
  },
  {
    id: "demo-booking-002",
    booking_reference: "VF-DEMO-2602",
    tourist_id: "demo-user-001",
    listing_id: DEMO_LISTINGS[2].id,
    business_id: DEMO_LISTINGS[2].business_id,
    start_date: "2026-12-14",
    end_date: "2026-12-17",
    quantity: 1,
    nights: 3,
    unit_price: 150,
    discount_amount: 0,
    subtotal: 450,
    commission_rate: 10,
    commission_amount: 45,
    provider_payout: 405,
    total_price: 450,
    currency: "USD",
    status: "pending" as const,
    payment_status: "unpaid" as const,
    guest_name: "Demo Traveller",
    guest_email: "traveller.demo@example.com",
    guest_phone: "+260 97 000 0001",
    special_requests: "River-facing deck room if available (Demo request).",
    provider_response_note: null,
    created_at: "2026-11-22T14:20:00Z",
    listing: {
      id: DEMO_LISTINGS[2].id,
      slug: DEMO_LISTINGS[2].slug,
      title: DEMO_LISTINGS[2].title,
      location_area: DEMO_LISTINGS[2].location_area,
    },
    business: {
      business_name: "Demo Livingstone River Lodges",
      contact_phone: "+260 97 000 2000",
    },
    messages: [],
    reviews: [],
  },
];

export const DEMO_NOTIFICATIONS = [
  {
    id: "demo-notif-1",
    title: "Demo Booking Confirmed",
    message:
      "Demo Zambezi Heritage Tours confirmed your sample booking request VF-DEMO-2601.",
    created_at: "2026-11-20T10:10:00Z",
  },
  {
    id: "demo-notif-2",
    title: "Green Season Demo Offer",
    message:
      "10% demonstration seasonal discount is active on Mosi-oa-Tunya Guided Rainforest Walk.",
    created_at: "2026-11-21T08:00:00Z",
  },
];

export const DEMO_WISHLISTS = [
  { id: "demo-wish-1", listing: DEMO_LISTINGS[1] },
  { id: "demo-wish-2", listing: DEMO_LISTINGS[3] },
  { id: "demo-wish-3", listing: DEMO_LISTINGS[6] },
];

export const DEMO_ITINERARIES = [
  {
    id: "demo-itin-1",
    title: "3-Day Livingstone & Victoria Falls Sample Trip (Demo)",
    start_date: "2026-12-14",
    end_date: "2026-12-17",
    notes: "Sample itinerary illustrating day-by-day trip planning.",
    items: [
      {
        id: "demo-item-1",
        day_number: 1,
        scheduled_time: "08:30",
        custom_title: "Mosi-oa-Tunya Guided Rainforest Walk",
        notes: "Meet guide at Victoria Falls Park main gate",
      },
      {
        id: "demo-item-2",
        day_number: 1,
        scheduled_time: "16:00",
        custom_title: "Upper Zambezi Sunset Boat Safari",
        notes: "Bring light jacket for evening river breeze",
      },
      {
        id: "demo-item-3",
        day_number: 2,
        scheduled_time: "07:30",
        custom_title: "Batoka Gorge White-Water Rafting",
        notes: "Full-day adventure excursion",
      },
      {
        id: "demo-item-4",
        day_number: 3,
        scheduled_time: "10:00",
        custom_title: "Livingstone Cultural Heritage & Mukuni Craft Walk",
        notes: "Souvenirs before LVI airport transfer",
      },
    ],
  },
];

export const DEMO_PROVIDER_BUSINESS = {
  id: "41111111-1111-4111-8111-000000000001",
  owner_id: "demo-provider-001",
  business_name: "Demo Zambezi Heritage Tours",
  slug: "demo-zambezi-heritage-tours",
  tagline: "Certified Livingstone guides for Victoria Falls & Upper Zambezi excursions (Demo)",
  description:
    "Demonstration provider profile illustrating how local Livingstone tourism businesses manage verification documents, service listings, seasonal discounts, availability calendars, and guest bookings.",
  business_type: "operator",
  registration_number: "DEMO-ZTA-LVI-2026",
  contact_email: "provider.demo@example.com",
  contact_phone: "+260 97 000 1000",
  website_url: "",
  address: "Mosi-oa-Tunya Road, Livingstone, Zambia",
  city: "Livingstone",
  country: "Zambia",
  verification_status: "verified" as const,
  verification_notes: "Sample verified business badge shown in Preview Mode.",
  is_demo: true,
};

export const DEMO_PROVIDER_DOCS = [
  {
    id: "demo-doc-1",
    document_type: "zta_license",
    file_name: "demo-zta-tourism-license-2026.pdf",
  },
  {
    id: "demo-doc-2",
    document_type: "pacra_cert",
    file_name: "demo-pacra-registration-certificate.pdf",
  },
];

export const DEMO_ADMIN_USERS = [
  {
    id: "demo-u-1",
    full_name: "Demo Platform Admin",
    email: "admin.demo@example.com",
    role: "admin",
    is_active: true,
  },
  {
    id: "demo-u-2",
    full_name: "Demo Zambezi Heritage Owner",
    email: "provider.demo@example.com",
    role: "provider",
    is_active: true,
  },
  {
    id: "demo-u-3",
    full_name: "Demo Traveller",
    email: "traveller.demo@example.com",
    role: "tourist",
    is_active: true,
  },
];

export const DEMO_ADMIN_BUSINESSES = [
  {
    ...DEMO_PROVIDER_BUSINESS,
    documents: DEMO_PROVIDER_DOCS,
  },
  {
    id: "41111111-1111-4111-8111-000000000002",
    business_name: "Demo Livingstone River Lodges",
    business_type: "lodge",
    contact_email: "lodges.demo@example.com",
    contact_phone: "+260 97 000 2000",
    registration_number: "DEMO-PACRA-8841",
    address: "Zambezi Riverfront, Livingstone, Zambia",
    verification_status: "pending" as const,
    verification_notes: "Awaiting administrator document check (Demo).",
    documents: [
      {
        id: "demo-doc-3",
        document_type: "pacra_cert",
        file_name: "demo-lodge-pacra.pdf",
      },
    ],
  },
];

export const DEMO_CATEGORY_REQUESTS = [
  {
    id: "demo-cat-req-1",
    proposed_name: "Birding & Photographic Safaris (Demo Proposal)",
    justification:
      "Dedicated subcategory for specialist ornithology and photography guides along the Zambezi floodplains.",
    status: "pending",
  },
];

export const DEMO_COMPLAINTS = [
  {
    id: "demo-comp-1",
    subject: "Sample Pickup Timing Question (Demo Ticket)",
    description:
      "Demonstration support ticket showing how administrators track, annotate, and resolve tourist or provider complaints.",
    status: "open",
    resolution_notes: "",
  },
];

export const DEMO_AUDIT_LOGS = [
  {
    id: "demo-audit-1",
    action: "business_verified (demo)",
    entity_type: "business",
    entity_id: "demo-zambezi-heritage-tours",
    created_at: "2026-11-20T11:00:00Z",
  },
  {
    id: "demo-audit-2",
    action: "settings_updated (demo)",
    entity_type: "platform_settings",
    entity_id: "commission_rate=10%",
    created_at: "2026-11-19T16:30:00Z",
  },
];

export { DEMO_CATEGORIES, DEMO_LISTINGS };
