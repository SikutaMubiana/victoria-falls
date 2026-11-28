"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  businessProfileSchema,
  listingSchema,
  categoryRequestSchema,
  slugify,
} from "@/lib/validations";
import type { ActionResult } from "./marketplace";

async function getProviderContext() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, business: null };

  const { data: business } = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  return { supabase, user, business };
}

export async function upsertBusinessProfileAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Connect Supabase in .env.local first." };
  }

  const parsed = businessProfileSchema.safeParse({
    businessName: formData.get("businessName"),
    tagline: formData.get("tagline"),
    description: formData.get("description"),
    businessType: formData.get("businessType"),
    registrationNumber: formData.get("registrationNumber"),
    contactEmail: formData.get("contactEmail"),
    contactPhone: formData.get("contactPhone"),
    websiteUrl: formData.get("websiteUrl"),
    address: formData.get("address"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors[0]?.message || "Invalid business details.",
    };
  }

  const { supabase, user, business } = await getProviderContext();
  if (!user) return { ok: false, message: "Please log in first." };

  const payload = {
    business_name: parsed.data.businessName,
    tagline: parsed.data.tagline || "",
    description: parsed.data.description,
    business_type: parsed.data.businessType,
    registration_number: parsed.data.registrationNumber || null,
    contact_email: parsed.data.contactEmail,
    contact_phone: parsed.data.contactPhone,
    website_url: parsed.data.websiteUrl || null,
    address: parsed.data.address,
  };

  if (business) {
    const { error } = await supabase
      .from("businesses")
      .update(payload)
      .eq("id", business.id)
      .eq("owner_id", user.id);

    if (error) return { ok: false, message: error.message };
  } else {
    const uniqueSlug = `${slugify(parsed.data.businessName)}-${user.id.slice(0, 6)}`;
    const { error } = await supabase.from("businesses").insert({
      ...payload,
      owner_id: user.id,
      slug: uniqueSlug,
      verification_status: "pending",
      is_demo: false,
    });

    if (error) return { ok: false, message: error.message };
  }

  revalidatePath("/provider");
  revalidatePath("/provider/profile");
  revalidatePath("/provider/onboarding");
  revalidatePath("/admin/providers");
  return {
    ok: true,
    message: business
      ? "Business profile updated."
      : "Business registered and submitted for administrator verification.",
  };
}

export async function createListingAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Connect Supabase in .env.local first." };
  }

  const parsed = listingSchema.safeParse({
    title: formData.get("title"),
    summary: formData.get("summary"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    subcategoryId: formData.get("subcategoryId"),
    pricingUnit: formData.get("pricingUnit"),
    basePrice: formData.get("basePrice"),
    residentPrice: formData.get("residentPrice") ?? "",
    minGuests: formData.get("minGuests") || 1,
    maxGuests: formData.get("maxGuests") || 10,
    durationLabel: formData.get("durationLabel"),
    locationArea: formData.get("locationArea"),
    meetingPoint: formData.get("meetingPoint"),
    highlights: formData.get("highlights"),
    inclusions: formData.get("inclusions"),
    exclusions: formData.get("exclusions"),
    cancellationPolicy:
      formData.get("cancellationPolicy") ||
      "Free cancellation up to 48 hours before scheduled date.",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors[0]?.message || "Check listing fields.",
    };
  }

  const { supabase, user, business } = await getProviderContext();
  if (!user || !business) {
    return { ok: false, message: "Register your business profile first." };
  }

  const splitLines = (raw?: string) =>
    (raw || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

  const uniqueSlug = `${slugify(parsed.data.title)}-${Date.now().toString(36).slice(-4)}`;

  const { data: created, error } = await supabase
    .from("listings")
    .insert({
      business_id: business.id,
      category_id: parsed.data.categoryId,
      subcategory_id: parsed.data.subcategoryId || null,
      slug: uniqueSlug,
      title: parsed.data.title,
      summary: parsed.data.summary,
      description: parsed.data.description,
      pricing_unit: parsed.data.pricingUnit,
      base_price: parsed.data.basePrice,
      resident_price:
        parsed.data.residentPrice !== "" &&
          parsed.data.residentPrice !== undefined
          ? Number(parsed.data.residentPrice)
          : null,
      min_guests: parsed.data.minGuests,
      max_guests: parsed.data.maxGuests,
      duration_label: parsed.data.durationLabel || null,
      location_area: parsed.data.locationArea,
      meeting_point: parsed.data.meetingPoint || null,
      highlights: splitLines(parsed.data.highlights),
      inclusions: splitLines(parsed.data.inclusions),
      exclusions: splitLines(parsed.data.exclusions),
      cancellation_policy: parsed.data.cancellationPolicy,
      status: "pending_review",
      is_demo: false,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false, message: error?.message || "Failed to create listing." };
  }

  // Optional cover photo uploaded to Supabase Storage
  const photoUrl = String(formData.get("coverUrl") || "").trim();
  if (photoUrl) {
    await supabase.from("listing_media").insert({
      listing_id: created.id,
      url: photoUrl,
      alt_text: parsed.data.title,
      is_cover: true,
      sort_order: 1,
    });
  }

  revalidatePath("/provider/listings");
  revalidatePath("/admin/listings");
  return {
    ok: true,
    message: "Service listing created and submitted for moderation review.",
  };
}

export async function updateListingAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase not configured." };
  }

  const listingId = String(formData.get("listingId") || "");
  if (!listingId) return { ok: false, message: "Missing listing ID." };

  const parsed = listingSchema.safeParse({
    title: formData.get("title"),
    summary: formData.get("summary"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    subcategoryId: formData.get("subcategoryId"),
    pricingUnit: formData.get("pricingUnit"),
    basePrice: formData.get("basePrice"),
    residentPrice: formData.get("residentPrice") ?? "",
    minGuests: formData.get("minGuests") || 1,
    maxGuests: formData.get("maxGuests") || 10,
    durationLabel: formData.get("durationLabel"),
    locationArea: formData.get("locationArea"),
    meetingPoint: formData.get("meetingPoint"),
    highlights: formData.get("highlights"),
    inclusions: formData.get("inclusions"),
    exclusions: formData.get("exclusions"),
    cancellationPolicy:
      formData.get("cancellationPolicy") ||
      "Free cancellation up to 48 hours before scheduled date.",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors[0]?.message || "Check listing fields.",
    };
  }

  const { supabase, user, business } = await getProviderContext();
  if (!user || !business) {
    return { ok: false, message: "Business profile required." };
  }

  const splitLines = (raw?: string) =>
    (raw || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

  const requestedStatus = String(formData.get("status") || "");
  const allowedStatus = ["draft", "pending_review", "archived"].includes(
    requestedStatus
  )
    ? requestedStatus
    : undefined;

  const updatePayload: Record<string, unknown> = {
    category_id: parsed.data.categoryId,
    subcategory_id: parsed.data.subcategoryId || null,
    title: parsed.data.title,
    summary: parsed.data.summary,
    description: parsed.data.description,
    pricing_unit: parsed.data.pricingUnit,
    base_price: parsed.data.basePrice,
    resident_price:
      parsed.data.residentPrice !== "" &&
        parsed.data.residentPrice !== undefined
        ? Number(parsed.data.residentPrice)
        : null,
    min_guests: parsed.data.minGuests,
    max_guests: parsed.data.maxGuests,
    duration_label: parsed.data.durationLabel || null,
    location_area: parsed.data.locationArea,
    meeting_point: parsed.data.meetingPoint || null,
    highlights: splitLines(parsed.data.highlights),
    inclusions: splitLines(parsed.data.inclusions),
    exclusions: splitLines(parsed.data.exclusions),
    cancellation_policy: parsed.data.cancellationPolicy,
  };

  if (allowedStatus) {
    updatePayload.status = allowedStatus;
  }

  const { error } = await supabase
    .from("listings")
    .update(updatePayload)
    .eq("id", listingId)
    .eq("business_id", business.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/provider/listings");
  revalidatePath(`/provider/listings/${listingId}/edit`);
  revalidatePath("/explore");
  return { ok: true, message: "Listing updated successfully." };
}

export async function setListingCoverPhotoAction(
  listingId: string,
  mediaId: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, business } = await getProviderContext();
  if (!business) return { ok: false, message: "Unauthorized." };

  const { data: owned } = await supabase
    .from("listings")
    .select("id")
    .eq("id", listingId)
    .eq("business_id", business.id)
    .single();
  if (!owned) return { ok: false, message: "Listing not found." };

  await supabase
    .from("listing_media")
    .update({ is_cover: false })
    .eq("listing_id", listingId);

  const { error } = await supabase
    .from("listing_media")
    .update({ is_cover: true })
    .eq("id", mediaId)
    .eq("listing_id", listingId);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/provider/listings/${listingId}/edit`);
  revalidatePath("/explore");
  return { ok: true, message: "Cover photo updated." };
}

export async function deleteListingPhotoAction(
  listingId: string,
  mediaId: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, business } = await getProviderContext();
  if (!business) return { ok: false, message: "Unauthorized." };

  const { data: owned } = await supabase
    .from("listings")
    .select("id")
    .eq("id", listingId)
    .eq("business_id", business.id)
    .single();
  if (!owned) return { ok: false, message: "Listing not found." };

  const { data: mediaRow } = await supabase
    .from("listing_media")
    .select("storage_path")
    .eq("id", mediaId)
    .eq("listing_id", listingId)
    .single();

  if (mediaRow?.storage_path) {
    await supabase.storage.from("listing-media").remove([mediaRow.storage_path]);
  }

  const { error } = await supabase
    .from("listing_media")
    .delete()
    .eq("id", mediaId)
    .eq("listing_id", listingId);

  if (error) return { ok: false, message: error.message };

  revalidatePath(`/provider/listings/${listingId}/edit`);
  revalidatePath("/explore");
  return { ok: true, message: "Photo deleted." };
}

export async function addSeasonalPriceAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const listingId = String(formData.get("listingId") || "");
  const label = String(formData.get("label") || "").trim();
  const startDate = String(formData.get("startDate") || "");
  const endDate = String(formData.get("endDate") || "");
  const discountPercent = formData.get("discountPercent")
    ? Number(formData.get("discountPercent"))
    : null;

  if (
    !listingId ||
    !label ||
    !startDate ||
    !endDate ||
    discountPercent === null ||
    !Number.isFinite(discountPercent)
  ) {
    return { ok: false, message: "Complete all seasonal discount fields." };
  }
  if (endDate < startDate) {
    return { ok: false, message: "End date must be on or after start date." };
  }
  if (discountPercent < 1 || discountPercent > 90) {
    return { ok: false, message: "Discount must be between 1% and 90%." };
  }

  const { supabase, business } = await getProviderContext();
  if (!business) return { ok: false, message: "Business profile required." };

  const { data: owned } = await supabase
    .from("listings")
    .select("id")
    .eq("id", listingId)
    .eq("business_id", business.id)
    .single();
  if (!owned) return { ok: false, message: "Listing not found." };

  const { error } = await supabase.from("listing_seasonal_prices").insert({
    listing_id: listingId,
    label,
    start_date: startDate,
    end_date: endDate,
    discount_percent: discountPercent,
    is_active: true,
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/provider/listings");
  return { ok: true, message: "Seasonal pricing rule added." };
}

export async function upsertAvailabilitySlotAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const listingId = String(formData.get("listingId") || "");
  const availableDate = String(formData.get("availableDate") || "");
  const rawSlots = Number(formData.get("totalSlots") ?? 10);
  const totalSlots = Number.isFinite(rawSlots)
    ? Math.max(0, Math.floor(rawSlots))
    : 10;
  const isBlocked = formData.get("isBlocked") === "on";

  if (!listingId || !availableDate) {
    return { ok: false, message: "Select a listing and date." };
  }

  const { supabase, business } = await getProviderContext();
  if (!business) return { ok: false, message: "Business profile required." };

  const { data: owned } = await supabase
    .from("listings")
    .select("id")
    .eq("id", listingId)
    .eq("business_id", business.id)
    .single();
  if (!owned) return { ok: false, message: "Listing not found." };

  const { error } = await supabase.from("listing_availability").upsert(
    {
      listing_id: listingId,
      available_date: availableDate,
      total_slots: totalSlots,
      is_blocked: isBlocked,
    },
    { onConflict: "listing_id,available_date" }
  );

  if (error) return { ok: false, message: error.message };
  revalidatePath("/provider/listings");
  return { ok: true, message: "Availability calendar updated." };
}

export async function updateProviderBookingStatusAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const bookingId = String(formData.get("bookingId") || "");
  const status = String(formData.get("status") || "");
  const note = String(formData.get("providerNote") || "").trim();

  if (!bookingId || !["confirmed", "declined", "completed"].includes(status)) {
    return { ok: false, message: "Invalid booking status update." };
  }

  const { supabase, business } = await getProviderContext();
  if (!business) return { ok: false, message: "Business profile required." };

  const { error } = await supabase
    .from("bookings")
    .update({
      status,
      provider_response_note: note || null,
    })
    .eq("id", bookingId)
    .eq("business_id", business.id);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/provider/bookings");
  revalidatePath("/dashboard/bookings");
  return { ok: true, message: `Booking marked as ${status}.` };
}

export async function submitCategoryRequestAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };

  const parsed = categoryRequestSchema.safeParse({
    parentCategoryId: formData.get("parentCategoryId"),
    proposedName: formData.get("proposedName"),
    justification: formData.get("justification"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.errors[0]?.message || "Invalid category request.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized." };

  const { error } = await supabase.from("category_requests").insert({
    requester_id: user.id,
    parent_category_id: parsed.data.parentCategoryId || null,
    proposed_name: parsed.data.proposedName,
    justification: parsed.data.justification,
  });

  if (error) return { ok: false, message: error.message };
  revalidatePath("/provider/profile");
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category suggestion submitted for admin review." };
}
