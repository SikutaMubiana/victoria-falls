import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCategories } from "@/lib/data";
import { DEMO_LISTINGS, DEMO_PROVIDER_BUSINESS } from "@/lib/demo-dashboards";
import { updateListingAction } from "@/app/actions/provider";
import { ListingPhotoManager } from "@/components/provider/ListingPhotoManager";
import type { Listing, ListingMedia } from "@/types/marketplace";

interface EditListingPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditListingPage({ params }: EditListingPageProps) {
  const { id } = await params;
  const supabaseReady = isSupabaseConfigured();
  const categories = await getCategories();

  let userId = DEMO_PROVIDER_BUSINESS.owner_id;
  let listing: Listing | null =
    DEMO_LISTINGS.find((l) => l.id === id) ?? null;

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) redirect("/login?next=/provider/listings");
    userId = user.id;

    const supabase = await createServerSupabaseClient();
    const { data: business } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!business) redirect("/provider/onboarding");

    const { data } = await supabase
      .from("listings")
      .select("*, media:listing_media(*)")
      .eq("id", id)
      .eq("business_id", business.id)
      .single();

    listing = (data as unknown as Listing | null) ?? null;
  }

  if (!listing) {
    notFound();
  }

  const media: ListingMedia[] = listing.media ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/provider/listings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zambezi-800 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Listings
        </Link>
        <span className="px-3 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
          Status: {listing.status.replace("_", " ")}
        </span>
      </div>

      {/* Multi-Photo Uploader */}
      <ListingPhotoManager
        listingId={listing.id}
        userId={userId}
        initialMedia={media}
        supabaseReady={supabaseReady}
      />

      {/* Full Edit Form */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900 mb-1">
          Edit Listing Details & Rates
        </h1>
        <p className="text-sm text-stone-600 mb-6">
          Update descriptions, International & Zambian Resident pricing, inclusions, and listing visibility.
        </p>

        <form
          action={async (fd) => {
            "use server";
            await updateListingAction(fd);
          }}
          className="space-y-4"
        >
          <input type="hidden" name="listingId" value={listing.id} />
          <input type="hidden" name="minGuests" value={listing.min_guests} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Listing Title
              </label>
              <input
                name="title"
                required
                disabled={!supabaseReady}
                defaultValue={listing.title}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Category
              </label>
              <select
                name="categoryId"
                required
                disabled={!supabaseReady}
                defaultValue={listing.category_id}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Short Summary
            </label>
            <input
              name="summary"
              required
              disabled={!supabaseReady}
              defaultValue={listing.summary}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Full Description
            </label>
            <textarea
              name="description"
              required
              disabled={!supabaseReady}
              rows={4}
              defaultValue={listing.description}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Pricing Unit
              </label>
              <select
                name="pricingUnit"
                disabled={!supabaseReady}
                defaultValue={listing.pricing_unit}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
              >
                <option value="per_person">Per Person</option>
                <option value="per_night">Per Night</option>
                <option value="per_group">Per Group / Vehicle</option>
                <option value="flat">Flat Rate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                International Price (USD)
              </label>
              <input
                type="number"
                name="basePrice"
                min={1}
                step="0.01"
                required
                disabled={!supabaseReady}
                defaultValue={listing.base_price}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Zambian / SADC Rate (USD)
              </label>
              <input
                type="number"
                name="residentPrice"
                min={0}
                step="0.01"
                disabled={!supabaseReady}
                defaultValue={listing.resident_price ?? ""}
                placeholder="Optional"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Max Guests
              </label>
              <input
                type="number"
                name="maxGuests"
                min={1}
                disabled={!supabaseReady}
                defaultValue={listing.max_guests}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Duration
              </label>
              <input
                name="durationLabel"
                disabled={!supabaseReady}
                defaultValue={listing.duration_label || ""}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Location Area
              </label>
              <input
                name="locationArea"
                required
                disabled={!supabaseReady}
                defaultValue={listing.location_area}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Meeting Point
              </label>
              <input
                name="meetingPoint"
                disabled={!supabaseReady}
                defaultValue={listing.meeting_point || ""}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Highlights (one per line)
              </label>
              <textarea
                name="highlights"
                rows={3}
                disabled={!supabaseReady}
                defaultValue={(listing.highlights ?? []).join("\n")}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Inclusions (one per line)
              </label>
              <textarea
                name="inclusions"
                rows={3}
                disabled={!supabaseReady}
                defaultValue={(listing.inclusions ?? []).join("\n")}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Exclusions (one per line)
              </label>
              <textarea
                name="exclusions"
                rows={3}
                disabled={!supabaseReady}
                defaultValue={(listing.exclusions ?? []).join("\n")}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Cancellation Policy
              </label>
              <input
                name="cancellationPolicy"
                required
                disabled={!supabaseReady}
                defaultValue={listing.cancellation_policy}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Listing Workflow State
              </label>
              <select
                name="status"
                disabled={!supabaseReady}
                defaultValue={
                  listing.status === "published" ? "" : listing.status
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
              >
                {listing.status === "published" && (
                  <option value="">Keep Published</option>
                )}
                <option value="pending_review">Submit for Admin Review</option>
                <option value="draft">Save as Draft</option>
                <option value="archived">Archive Listing</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-6 py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Save Listing Changes" : "Connect Supabase to Save"}
          </button>
        </form>
      </div>
    </div>
  );
}
