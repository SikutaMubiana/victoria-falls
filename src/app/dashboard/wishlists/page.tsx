import Link from "next/link";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_WISHLISTS } from "@/lib/demo-dashboards";
import { toggleWishlistAction } from "@/app/actions/marketplace";
import { formatCurrency } from "@/lib/pricing";

export default async function WishlistsPage() {
  const supabaseReady = isSupabaseConfigured();
  let items: {
    id: string;
    listing: {
      id: string;
      slug: string;
      title: string;
      base_price: number;
      currency: string;
      location_area: string;
    } | null;
  }[] = DEMO_WISHLISTS.map((w) => ({
    id: w.id,
    listing: {
      id: w.listing.id,
      slug: w.listing.slug,
      title: w.listing.title,
      base_price: w.listing.base_price,
      currency: w.listing.currency,
      location_area: w.listing.location_area,
    },
  }));

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;

    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("wishlists")
      .select("id, listing:listings(id, slug, title, base_price, currency, location_area)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    items = (data ?? []) as unknown as typeof items;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">Saved Wishlists</h1>
        <p className="text-sm text-stone-600 mt-1">
          Compare your favourite Victoria Falls lodges, tours, dining, and adventure activities.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-mist-200 p-10 text-center space-y-3">
          <p className="text-sm text-stone-600">No saved experiences yet.</p>
          <Link
            href="/explore"
            className="inline-block px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold"
          >
            Browse Services
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((w) => {
            const listing = w.listing;
            if (!listing) return null;
            return (
              <div
                key={w.id}
                className="bg-white rounded-2xl border border-mist-200 p-5 flex flex-col justify-between gap-3 shadow-xs"
              >
                <div>
                  <Link
                    href={`/listings/${listing.slug}`}
                    className="font-serif font-bold text-lg text-stone-900 hover:text-zambezi-800"
                  >
                    {listing.title}
                  </Link>
                  <p className="text-xs text-stone-500 mt-1">
                    {listing.location_area}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-mist-200">
                  <span className="font-bold text-zambezi-950">
                    {formatCurrency(Number(listing.base_price), listing.currency)}
                  </span>
                  <form
                    action={async () => {
                      "use server";
                      await toggleWishlistAction(listing.id);
                    }}
                  >
                    <button
                      type="submit"
                      disabled={!supabaseReady}
                      className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-40"
                    >
                      {supabaseReady ? "Remove" : "Demo Item"}
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
