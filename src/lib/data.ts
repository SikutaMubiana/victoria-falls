import { unstable_rethrow } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_CATEGORIES, DEMO_LISTINGS } from "@/lib/demo-catalog";
import type { Category, Listing, Review } from "@/types/marketplace";

export interface ListingFilters {
  query?: string;
  category?: string;
  subcategory?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "featured" | "price_asc" | "price_desc" | "newest";
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return DEMO_CATEGORIES;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*, subcategories(*)")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return DEMO_CATEGORIES;
    }

    return data as Category[];
  } catch (error) {
    unstable_rethrow(error);
    return DEMO_CATEGORIES;
  }
}

export async function getListings(filters: ListingFilters = {}): Promise<{
  listings: Listing[];
  usingDemoFallback: boolean;
}> {
  const applyMemoryFilters = (items: Listing[]) => {
    let result = [...items];

    if (filters.query) {
      const q = filters.query.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.location_area.toLowerCase().includes(q) ||
          item.category?.name.toLowerCase().includes(q) ||
          item.subcategory?.name.toLowerCase().includes(q)
      );
    }

    if (filters.category) {
      result = result.filter((item) => item.category?.slug === filters.category);
    }

    if (filters.subcategory) {
      result = result.filter(
        (item) => item.subcategory?.slug === filters.subcategory
      );
    }

    if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
      result = result.filter((item) => Number(item.base_price) >= filters.minPrice!);
    }

    if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
      result = result.filter((item) => Number(item.base_price) <= filters.maxPrice!);
    }

    switch (filters.sort) {
      case "price_asc":
        result.sort((a, b) => Number(a.base_price) - Number(b.base_price));
        break;
      case "price_desc":
        result.sort((a, b) => Number(b.base_price) - Number(a.base_price));
        break;
      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
      default:
        result.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
        break;
    }

    return result;
  };

  if (!isSupabaseConfigured()) {
    return {
      listings: applyMemoryFilters(DEMO_LISTINGS),
      usingDemoFallback: true,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("listings")
      .select(
        `
        *,
        business:businesses(id, business_name, slug, verification_status, city, is_demo),
        category:categories(id, slug, name),
        subcategory:subcategories(id, slug, name),
        media:listing_media(*),
        seasonal_prices:listing_seasonal_prices(*),
        reviews(rating, moderation_status)
      `
      )
      .eq("status", "published")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return {
        listings: applyMemoryFilters(DEMO_LISTINGS),
        usingDemoFallback: true,
      };
    }

    const hydrated: Listing[] = data.map((row: Record<string, unknown>) => {
      const publishedReviews = Array.isArray(row.reviews)
        ? (row.reviews as { rating: number; moderation_status: string }[]).filter(
            (r) => r.moderation_status === "published"
          )
        : [];
      const reviewCount = publishedReviews.length;
      const averageRating =
        reviewCount > 0
          ? Number(
              (
                publishedReviews.reduce((acc, r) => acc + r.rating, 0) /
                reviewCount
              ).toFixed(1)
            )
          : null;

      return {
        ...(row as unknown as Listing),
        average_rating: averageRating,
        review_count: reviewCount,
      };
    });

    return {
      listings: applyMemoryFilters(hydrated),
      usingDemoFallback: false,
    };
  } catch (error) {
    unstable_rethrow(error);
    return {
      listings: applyMemoryFilters(DEMO_LISTINGS),
      usingDemoFallback: true,
    };
  }
}

export async function getListingBySlug(slug: string): Promise<{
  listing: Listing | null;
  reviews: Review[];
  usingDemoFallback: boolean;
}> {
  if (!isSupabaseConfigured()) {
    const found = DEMO_LISTINGS.find((l) => l.slug === slug) ?? null;
    return { listing: found, reviews: [], usingDemoFallback: true };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("listings")
      .select(
        `
        *,
        business:businesses(id, business_name, slug, verification_status, city, is_demo),
        category:categories(id, slug, name),
        subcategory:subcategories(id, slug, name),
        media:listing_media(*),
        seasonal_prices:listing_seasonal_prices(*),
        availability:listing_availability(*)
      `
      )
      .eq("slug", slug)
      .eq("status", "published")
      .single();

    if (error || !data) {
      const demo = DEMO_LISTINGS.find((l) => l.slug === slug) ?? null;
      return { listing: demo, reviews: [], usingDemoFallback: true };
    }

    const { data: reviewRows } = await supabase
      .from("reviews")
      .select("*, profile:profiles(full_name)")
      .eq("listing_id", data.id)
      .eq("moderation_status", "published")
      .order("created_at", { ascending: false });

    const reviews: Review[] = (reviewRows ?? []).map((r: Record<string, unknown>) => ({
      ...(r as unknown as Review),
      author_name:
        (r.profile as { full_name?: string } | null)?.full_name || "Verified Traveller",
    }));

    const avg =
      reviews.length > 0
        ? Number(
            (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
          )
        : null;

    return {
      listing: {
        ...(data as unknown as Listing),
        average_rating: avg,
        review_count: reviews.length,
      },
      reviews,
      usingDemoFallback: false,
    };
  } catch (error) {
    unstable_rethrow(error);
    const demo = DEMO_LISTINGS.find((l) => l.slug === slug) ?? null;
    return { listing: demo, reviews: [], usingDemoFallback: true };
  }
}
