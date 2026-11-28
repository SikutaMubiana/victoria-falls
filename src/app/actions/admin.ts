"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { categorySchema, slugify } from "@/lib/validations";
import type { ActionResult } from "./marketplace";

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, adminId: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin" || !profile.is_active) {
    return { supabase, adminId: null };
  }

  return { supabase, adminId: user.id };
}

export async function updateUserRoleOrStatusAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const userId = String(formData.get("userId") || "");
  const role = String(formData.get("role") || "");
  const isActive = formData.get("isActive") === "true";

  if (!userId || !["tourist", "provider", "admin"].includes(role)) {
    return { ok: false, message: "Invalid user update parameters." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role, is_active: isActive })
    .eq("id", userId);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: adminId,
    action: "user_updated",
    entity_type: "profile",
    entity_id: userId,
    metadata: { role, is_active: isActive },
  });

  revalidatePath("/admin/users");
  return { ok: true, message: "User account updated." };
}

export async function reviewBusinessVerificationAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const businessId = String(formData.get("businessId") || "");
  const status = String(formData.get("verificationStatus") || "");
  const notes = String(formData.get("verificationNotes") || "").trim();

  if (
    !businessId ||
    !["verified", "rejected", "under_review", "suspended"].includes(status)
  ) {
    return { ok: false, message: "Invalid verification decision." };
  }

  const { error } = await supabase
    .from("businesses")
    .update({
      verification_status: status,
      verification_notes: notes || null,
      verified_by: adminId,
      verified_at: status === "verified" ? new Date().toISOString() : null,
    })
    .eq("id", businessId);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: adminId,
    action: `business_${status}`,
    entity_type: "business",
    entity_id: businessId,
    metadata: { notes },
  });

  revalidatePath("/admin/providers");
  revalidatePath("/provider");
  return { ok: true, message: `Business marked as ${status}.` };
}

export async function moderateListingAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const listingId = String(formData.get("listingId") || "");
  const status = String(formData.get("status") || "");
  const isFeatured = formData.get("isFeatured") === "true";
  const notes = String(formData.get("moderationNotes") || "").trim();

  if (!listingId || !["published", "rejected", "archived", "pending_review"].includes(status)) {
    return { ok: false, message: "Invalid moderation action." };
  }

  const { error } = await supabase
    .from("listings")
    .update({
      status,
      is_featured: isFeatured,
      moderation_notes: notes || null,
    })
    .eq("id", listingId);

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: adminId,
    action: `listing_${status}`,
    entity_type: "listing",
    entity_id: listingId,
    metadata: { is_featured: isFeatured, notes },
  });

  revalidatePath("/admin/listings");
  revalidatePath("/explore");
  revalidatePath("/");
  return { ok: true, message: `Listing status updated to ${status}.` };
}

export async function createCategoryAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || "").trim() || slugify(name);
  const description = String(formData.get("description") || "").trim();

  const parsed = categorySchema.safeParse({ name, slug, description });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.errors[0]?.message || "Invalid category." };
  }

  const { error } = await supabase.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description,
    icon_name: parsed.data.iconName,
    image_url: "/images/hero-victoria-falls.jpg",
  });

  if (error) return { ok: false, message: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: adminId,
    action: "category_created",
    entity_type: "category",
    entity_id: parsed.data.slug,
    metadata: { name: parsed.data.name },
  });

  revalidatePath("/admin/categories");
  revalidatePath("/");
  return { ok: true, message: "Category created." };
}

export async function reviewCategoryRequestAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const requestId = String(formData.get("requestId") || "");
  const decision = String(formData.get("decision") || "");
  const adminNotes = String(formData.get("adminNotes") || "").trim();

  if (!requestId || !["approved", "rejected"].includes(decision)) {
    return { ok: false, message: "Invalid decision." };
  }

  const { data: reqRow } = await supabase
    .from("category_requests")
    .select("*")
    .eq("id", requestId)
    .single();

  if (!reqRow) return { ok: false, message: "Category request not found." };

  if (decision === "approved") {
    const newSlug = slugify(reqRow.proposed_name);
    if (reqRow.parent_category_id) {
      const { error: subErr } = await supabase.from("subcategories").insert({
        category_id: reqRow.parent_category_id,
        name: reqRow.proposed_name,
        slug: newSlug,
      });
      if (subErr) return { ok: false, message: subErr.message };
    } else {
      const { error: catErr } = await supabase.from("categories").insert({
        name: reqRow.proposed_name,
        slug: newSlug,
        description: reqRow.justification,
        image_url: "/images/hero-victoria-falls.jpg",
      });
      if (catErr) return { ok: false, message: catErr.message };
    }
  }

  const { error: updateErr } = await supabase
    .from("category_requests")
    .update({
      status: decision,
      admin_notes: adminNotes || null,
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (updateErr) return { ok: false, message: updateErr.message };

  revalidatePath("/admin/categories");
  revalidatePath("/");
  return { ok: true, message: `Category proposal ${decision}.` };
}

export async function moderateReviewAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const reviewId = String(formData.get("reviewId") || "");
  const moderationStatus = String(formData.get("moderationStatus") || "");

  if (!reviewId || !["published", "flagged", "hidden"].includes(moderationStatus)) {
    return { ok: false, message: "Invalid review moderation status." };
  }

  const { error } = await supabase
    .from("reviews")
    .update({ moderation_status: moderationStatus })
    .eq("id", reviewId);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/reviews");
  return { ok: true, message: `Review marked as ${moderationStatus}.` };
}

export async function resolveComplaintAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const complaintId = String(formData.get("complaintId") || "");
  const status = String(formData.get("status") || "");
  const resolutionNotes = String(formData.get("resolutionNotes") || "").trim();

  if (
    !complaintId ||
    !["open", "investigating", "resolved", "dismissed"].includes(status)
  ) {
    return { ok: false, message: "Invalid complaint status." };
  }

  const { error } = await supabase
    .from("complaints")
    .update({
      status,
      resolution_notes: resolutionNotes || null,
      resolved_by: adminId,
    })
    .eq("id", complaintId);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/reviews");
  return { ok: true, message: "Complaint status updated." };
}

export async function updatePlatformSettingAction(
  formData: FormData
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: false, message: "Supabase not configured." };
  const { supabase, adminId } = await requireAdmin();
  if (!adminId) return { ok: false, message: "Administrator privileges required." };

  const commissionRate = Number(formData.get("commissionRate") ?? 10);
  const supportEmail = String(formData.get("supportEmail") || "support@victoriafalls.com").trim();
  const supportPhone = String(formData.get("supportPhone") || "+260 97 123 4567").trim();

  if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 40) {
    return { ok: false, message: "Commission rate must be between 0% and 40%." };
  }

  const { error: upsertErr } = await supabase.from("platform_settings").upsert([
    {
      key: "commission_rate",
      value: commissionRate,
      description: "Default platform commission percentage",
      updated_by: adminId,
    },
    {
      key: "support_email",
      value: supportEmail,
      description: "Marketplace support email",
      updated_by: adminId,
    },
    {
      key: "support_phone",
      value: supportPhone,
      description: "Marketplace support phone",
      updated_by: adminId,
    },
  ]);

  if (upsertErr) return { ok: false, message: upsertErr.message };

  await supabase.from("audit_logs").insert({
    actor_id: adminId,
    action: "settings_updated",
    entity_type: "platform_settings",
    entity_id: "global",
    metadata: { commissionRate, supportEmail, supportPhone },
  });

  revalidatePath("/admin/settings");
  return { ok: true, message: "Platform settings saved." };
}
