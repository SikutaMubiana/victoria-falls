import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCategories } from "@/lib/data";
import {
  DEMO_LISTINGS,
  DEMO_PROVIDER_BUSINESS,
} from "@/lib/demo-dashboards";
import {
  createListingAction,
  addSeasonalPriceAction,
  upsertAvailabilitySlotAction,
} from "@/app/actions/provider";
import { formatCurrency, formatPricingUnit } from "@/lib/pricing";
import type { PricingUnit } from "@/types/marketplace";

export default async function ProviderListingsPage() {
  const supabaseReady = isSupabaseConfigured();
  const categories = await getCategories();

  let listings: {
    id: string;
    title: string;
    status: string;
    base_price: number;
    currency: string;
    pricing_unit: PricingUnit;
    categoryName: string;
  }[] = DEMO_LISTINGS.filter(
    (l) => l.business_id === DEMO_PROVIDER_BUSINESS.id
  ).map((l) => ({
    id: l.id,
    title: l.title,
    status: l.status,
    base_price: l.base_price,
    currency: l.currency,
    pricing_unit: l.pricing_unit,
    categoryName: l.category?.name || "Tours & Excursions",
  }));

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;

    const supabase = await createServerSupabaseClient();
    const { data: business } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!business) redirect("/provider/onboarding");

    const { data } = await supabase
      .from("listings")
      .select("id, title, status, base_price, currency, pricing_unit, category:categories(name)")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false });

    listings = (data ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status,
      base_price: Number(item.base_price),
      currency: item.currency,
      pricing_unit: item.pricing_unit as PricingUnit,
      categoryName: (item.category as { name?: string } | null)?.name || "",
    }));
  }

  return (
    <div className="space-y-8">
      {/* Create New Listing */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900 mb-1">
          Create Service Listing
        </h1>
        <p className="text-sm text-stone-600 mb-6">
          New listings enter administrator moderation before publishing on the Victoria Falls marketplace.
        </p>

        <form
          action={async (fd) => {
            "use server";
            await createListingAction(fd);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              name="title"
              required
              disabled={!supabaseReady}
              placeholder="Listing Title (e.g. Private Victoria Falls Sunrise Walk)"
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <select
              name="categoryId"
              required
              disabled={!supabaseReady}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
            >
              <option value="">Select Category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <input
            name="summary"
            required
            disabled={!supabaseReady}
            placeholder="Short summary (1–2 sentences shown on marketplace cards)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />

          <textarea
            name="description"
            required
            disabled={!supabaseReady}
            rows={3}
            placeholder="Detailed description of the experience, itinerary, or room amenities..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <select
              name="pricingUnit"
              disabled={!supabaseReady}
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
            >
              <option value="per_person">Per Person</option>
              <option value="per_night">Per Night</option>
              <option value="per_group">Per Group / Vehicle</option>
              <option value="flat">Flat Rate</option>
            </select>
            <input
              type="number"
              name="basePrice"
              min={1}
              step="0.01"
              required
              disabled={!supabaseReady}
              placeholder="Int'l Price (USD)"
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <input
              type="number"
              name="residentPrice"
              min={0}
              step="0.01"
              disabled={!supabaseReady}
              placeholder="Resident Rate (USD)"
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <input
              type="number"
              name="maxGuests"
              min={1}
              defaultValue={10}
              disabled={!supabaseReady}
              placeholder="Max Guests"
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <input
              name="durationLabel"
              disabled={!supabaseReady}
              placeholder="Duration (e.g. 3 hrs)"
              className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              name="locationArea"
              required
              disabled={!supabaseReady}
              defaultValue="Livingstone, Zambia"
              placeholder="Location Area"
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <input
              name="meetingPoint"
              disabled={!supabaseReady}
              placeholder="Meeting Point / Check-in Address"
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <textarea
              name="inclusions"
              rows={2}
              disabled={!supabaseReady}
              placeholder="Included items (one per line)"
              className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
            />
            <textarea
              name="exclusions"
              rows={2}
              disabled={!supabaseReady}
              placeholder="Excluded items (one per line)"
              className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
            />
          </div>

          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-6 py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady
              ? "Submit Listing for Review"
              : "Connect Supabase to Publish Listings"}
          </button>
        </form>
      </div>

      {/* Existing Listings with Seasonal Pricing & Availability Controls */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-stone-900">
          Your Service Listings ({listings.length})
        </h2>

        {listings.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-3xl border border-mist-200 p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900 mb-1.5">
                  {item.status.replace("_", " ")}
                </span>
                <h3 className="text-lg font-bold text-stone-900">{item.title}</h3>
                <p className="text-xs text-stone-500">
                  {item.categoryName} ·{" "}
                  {formatCurrency(item.base_price, item.currency)}{" "}
                  {formatPricingUnit(item.pricing_unit)}
                </p>
              </div>
              <Link
                href={`/provider/listings/${item.id}/edit`}
                className="px-4 py-2 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-xs font-semibold transition-colors"
              >
                Edit &amp; Manage Photos
              </Link>
            </div>

            {/* Seasonal Discount Form */}
            <form
              action={async (fd) => {
                "use server";
                await addSeasonalPriceAction(fd);
              }}
              className="p-4 rounded-2xl bg-mist-50 border border-mist-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center"
            >
              <input type="hidden" name="listingId" value={item.id} />
              <input
                name="label"
                required
                disabled={!supabaseReady}
                placeholder="Season (e.g. Green Season)"
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs disabled:opacity-60"
              />
              <input
                type="date"
                name="startDate"
                required
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs disabled:opacity-60"
              />
              <input
                type="date"
                name="endDate"
                required
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs disabled:opacity-60"
              />
              <input
                type="number"
                name="discountPercent"
                min={1}
                max={80}
                required
                disabled={!supabaseReady}
                placeholder="Discount %"
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl bg-sunset-600 text-white text-xs font-semibold disabled:opacity-40"
              >
                Add Seasonal Offer
              </button>
            </form>

            {/* Availability Date Override Form */}
            <form
              action={async (fd) => {
                "use server";
                await upsertAvailabilitySlotAction(fd);
              }}
              className="p-4 rounded-2xl bg-mist-50 border border-mist-200 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center"
            >
              <input type="hidden" name="listingId" value={item.id} />
              <input
                type="date"
                name="availableDate"
                required
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs disabled:opacity-60"
              />
              <input
                type="number"
                name="totalSlots"
                min={0}
                defaultValue={10}
                disabled={!supabaseReady}
                placeholder="Capacity"
                className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs disabled:opacity-60"
              />
              <label className="flex items-center gap-2 text-xs text-stone-700 px-2">
                <input type="checkbox" name="isBlocked" disabled={!supabaseReady} />
                Block this date
              </label>
              <button
                type="submit"
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold disabled:opacity-40"
              >
                Update Calendar
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
