"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  bookingSchema,
  reviewSchema,
  itinerarySchema,
  messageSchema,
  complaintSchema,
} from "@/lib/validations";
import { calculateBookingPrice } from "@/lib/pricing";
import type { PricingUnit, SeasonalPrice } from "@/types/marketplace";

export interface ActionResult {
  ok: boolean;
  message: string;
  bookingId?: string;
  bookingReference?: string;
}

export async function createBookingAction(input: {
  listingId: string;
  startDate: string;
  endDate?: string;
  quantity: number;
  rateTier?: "international" | "resident";
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Connect Supabase in .env.local to submit real PostgreSQL bookings.",
    };
  }

  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors[0]?.message || "Invalid booking details.",
    };
  }

  const today = new Date().toISOString().split("T")[0];
  if (parsed.data.startDate < today) {
    return { ok: false, message: "Visit date cannot be in the past." };
  }
  if (parsed.data.endDate && parsed.data.endDate < parsed.data.startDate) {
    return {
      ok: false,
      message: "Check-out date cannot be before check-in date.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Please log in to submit a booking request." };
  }

  // Authoritative server-side listing lookup (never trust client price)
  const { data: listing, error: listingErr } = await supabase
    .from("listings")
    .select(
      "id, business_id, title, pricing_unit, base_price, resident_price, currency, min_guests, max_guests, status, seasonal_prices:listing_seasonal_prices(*)"
    )
    .eq("id", parsed.data.listingId)
    .eq("status", "published")
    .single();

  if (listingErr || !listing) {
    return {
      ok: false,
      message:
        "This listing is not currently available in the live database. If you are viewing a demo listing, connect Supabase and publish a listing first.",
    };
  }

  if (
    parsed.data.quantity < listing.min_guests ||
    parsed.data.quantity > listing.max_guests
  ) {
    return {
      ok: false,
      message: `Quantity must be between ${listing.min_guests} and ${listing.max_guests}.`,
    };
  }

  // Check date availability / blockout
  const { data: slot } = await supabase
    .from("listing_availability")
    .select("*")
    .eq("listing_id", listing.id)
    .eq("available_date", parsed.data.startDate)
    .maybeSingle();

  if (slot?.is_blocked) {
    return {
      ok: false,
      message: "The selected date is blocked by the service provider.",
    };
  }

  if (slot && slot.booked_slots + parsed.data.quantity > slot.total_slots) {
    return {
      ok: false,
      message: `Only ${Math.max(0, slot.total_slots - slot.booked_slots)} slot(s) remaining on ${parsed.data.startDate}.`,
    };
  }

  // Fetch global commission setting
  const { data: commissionSetting } = await supabase
    .from("platform_settings")
    .select("value")
    .eq("key", "commission_rate")
    .maybeSingle();

  const commissionRate = Number(commissionSetting?.value ?? 10);

  const useResident =
    parsed.data.rateTier === "resident" &&
    listing.resident_price !== null &&
    listing.resident_price !== undefined;

  const effectiveBasePrice = useResident
    ? Number(listing.resident_price)
    : Number(listing.base_price);

  const breakdown = calculateBookingPrice({
    basePrice: effectiveBasePrice,
    pricingUnit: listing.pricing_unit as PricingUnit,
    startDate: parsed.data.startDate,
    endDate: parsed.data.endDate || null,
    quantity: parsed.data.quantity,
    seasonalPrices: (listing.seasonal_prices ?? []) as SeasonalPrice[],
    customDatePrice:
      !useResident && slot?.custom_price ? Number(slot.custom_price) : null,
    commissionRate,
  });

  const { data: created, error: insertError } = await supabase
    .from("bookings")
    .insert({
      booking_reference: "",
      tourist_id: user.id,
      listing_id: listing.id,
      business_id: listing.business_id,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate || null,
      quantity: parsed.data.quantity,
      nights: breakdown.nights,
      unit_price: breakdown.effectiveUnitPrice,
      rate_tier: useResident ? "resident" : "international",
      discount_amount: breakdown.discountAmount,
      subtotal: breakdown.subtotal,
      commission_rate: breakdown.commissionRate,
      commission_amount: breakdown.commissionAmount,
      provider_payout: breakdown.providerPayout,
      total_price: breakdown.totalPrice,
      currency: listing.currency,
      status: "pending",
      payment_status: "unpaid",
      guest_name: parsed.data.guestName,
      guest_email: parsed.data.guestEmail,
      guest_phone: parsed.data.guestPhone,
      special_requests: parsed.data.specialRequests || null,
    })
    .select("id, booking_reference")
    .single();

  if (insertError || !created) {
    return {
      ok: false,
      message: insertError?.message || "Could not create booking request.",
    };
  }

  revalidatePath("/dashboard/bookings");
  revalidatePath("/provider/bookings");

  return {
    ok: true,
    bookingId: created.id,
    bookingReference: created.booking_reference,
    message: `Booking request ${created.booking_reference} submitted! Your digital QR pass is ready.`,
  };
}

export async function cancelBookingAction(bookingId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase
    .from("bookings")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
    .eq("id", bookingId)
    .eq("tourist_id", user.id)
    .in("status", ["pending", "confirmed"]);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/bookings");
  revalidatePath("/provider/bookings");
  return { ok: true, message: "Booking cancelled." };
}

export async function toggleWishlistAction(listingId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Connect Supabase to save wishlists." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Log in to save favourites." };

  const { data: existing } = await supabase
    .from("wishlists")
    .select("id")
    .eq("user_id", user.id)
    .eq("listing_id", listingId)
    .maybeSingle();

  if (existing) {
    await supabase.from("wishlists").delete().eq("id", existing.id);
    revalidatePath("/dashboard/wishlists");
    return { ok: true, message: "Removed from wishlist." };
  }

  const { error } = await supabase
    .from("wishlists")
    .insert({ user_id: user.id, listing_id: listingId });
  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/wishlists");
  return { ok: true, message: "Saved to wishlist." };
}

export async function createItineraryAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const parsed = itinerarySchema.safeParse({
    title: formData.get("title"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message || "Invalid itinerary." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase.from("itineraries").insert({
    user_id: user.id,
    title: parsed.data.title,
    start_date: parsed.data.startDate || null,
    end_date: parsed.data.endDate || null,
    notes: parsed.data.notes || "",
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/dashboard/itineraries");
  return { ok: true, message: "Travel itinerary created." };
}

export async function addItineraryItemAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const itineraryId = String(formData.get("itineraryId") || "");
  const customTitle = String(formData.get("customTitle") || "").trim();
  const rawDay = Number(formData.get("dayNumber") || 1);
  const dayNumber = Number.isFinite(rawDay) ? Math.max(1, Math.floor(rawDay)) : 1;
  const scheduledTime = String(formData.get("scheduledTime") || "").trim();
  const notes = String(formData.get("notes") || "").trim();

  if (!itineraryId || customTitle.length < 2) {
    return { ok: false, message: "Provide a valid activity title." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase.from("itinerary_items").insert({
    itinerary_id: itineraryId,
    day_number: dayNumber,
    scheduled_time: scheduledTime || null,
    custom_title: customTitle,
    notes,
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/dashboard/itineraries");
  return { ok: true, message: "Activity added to itinerary." };
}

export async function submitReviewAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const parsed = reviewSchema.safeParse({
    bookingId: formData.get("bookingId"),
    listingId: formData.get("listingId"),
    rating: formData.get("rating"),
    title: formData.get("title"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message || "Invalid review." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase.from("reviews").insert({
    booking_id: parsed.data.bookingId,
    listing_id: parsed.data.listingId,
    tourist_id: user.id,
    rating: parsed.data.rating,
    title: parsed.data.title,
    comment: parsed.data.comment,
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/dashboard/bookings");
  return { ok: true, message: "Verified review published." };
}

export async function sendBookingMessageAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const parsed = messageSchema.safeParse({
    bookingId: formData.get("bookingId"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message || "Invalid message." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase.from("messages").insert({
    booking_id: parsed.data.bookingId,
    sender_id: user.id,
    body: parsed.data.body,
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/dashboard/bookings");
  revalidatePath("/provider/bookings");
  return { ok: true, message: "Message sent." };
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const fullName = String(formData.get("fullName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const country = String(formData.get("country") || "").trim();

  if (fullName.length < 2) {
    return { ok: false, message: "Full name must be at least 2 characters." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone: phone || null, country: country || null })
    .eq("id", user.id);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/dashboard/profile");
  return { ok: true, message: "Profile updated." };
}

export async function submitComplaintAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const parsed = complaintSchema.safeParse({
    bookingId: formData.get("bookingId"),
    subject: formData.get("subject"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message || "Invalid report." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase.from("complaints").insert({
    reporter_id: user.id,
    booking_id: parsed.data.bookingId || null,
    subject: parsed.data.subject,
    description: parsed.data.description,
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/reviews");
  return { ok: true, message: "Complaint logged for platform support review." };
}
