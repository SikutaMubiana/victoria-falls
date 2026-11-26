import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_LISTINGS } from "@/lib/demo-dashboards";
import { moderateListingAction } from "@/app/actions/admin";
import { formatCurrency } from "@/lib/pricing";

export default async function AdminListingsPage() {
  const supabaseReady = isSupabaseConfigured();
  let listings = DEMO_LISTINGS.map((l) => ({
    id: l.id,
    title: l.title,
    summary: l.summary,
    status: l.status,
    base_price: l.base_price,
    currency: l.currency,
    is_featured: l.is_featured,
    moderation_notes: l.moderation_notes,
    businessName: l.business?.business_name || "",
    categoryName: l.category?.name || "",
  }));

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("listings")
      .select("*, business:businesses(business_name), category:categories(name)")
      .order("created_at", { ascending: false });

    listings = (data ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.summary,
      status: item.status,
      base_price: Number(item.base_price),
      currency: item.currency,
      is_featured: item.is_featured,
      moderation_notes: item.moderation_notes,
      businessName:
        (item.business as { business_name?: string } | null)?.business_name || "",
      categoryName: (item.category as { name?: string } | null)?.name || "",
    }));
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">Listing Moderation</h1>
        <p className="text-sm text-stone-600 mt-1">
          Approve accurate provider offerings, reject incomplete listings, or feature standout Livingstone experiences.
        </p>
      </div>

      {listings.map((item) => (
        <div
          key={item.id}
          className="bg-white rounded-3xl border border-mist-200 p-6 space-y-3 shadow-xs"
        >
          <div className="flex flex-wrap justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900">{item.title}</h2>
              <p className="text-xs text-stone-500">
                {item.businessName} · {item.categoryName} ·{" "}
                {formatCurrency(item.base_price, item.currency)}
              </p>
              <p className="text-sm text-stone-600 mt-1">{item.summary}</p>
            </div>
            <span className="h-fit px-3 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
              {item.status.replace("_", " ")}
            </span>
          </div>

          <form
            action={async (fd) => {
              "use server";
              await moderateListingAction(fd);
            }}
            className="flex flex-wrap items-center gap-2 pt-3 border-t border-mist-200"
          >
            <input type="hidden" name="listingId" value={item.id} />
            <input
              name="moderationNotes"
              disabled={!supabaseReady}
              defaultValue={item.moderation_notes || ""}
              placeholder="Moderation note..."
              className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
            />
            <select
              name="isFeatured"
              disabled={!supabaseReady}
              defaultValue={String(item.is_featured)}
              className="px-3 py-2 rounded-xl border border-stone-300 text-xs bg-white disabled:bg-mist-50"
            >
              <option value="false">Standard</option>
              <option value="true">Featured</option>
            </select>
            <button
              type="submit"
              name="status"
              value="published"
              disabled={!supabaseReady}
              className="px-3.5 py-2 rounded-xl bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
            >
              Publish
            </button>
            <button
              type="submit"
              name="status"
              value="rejected"
              disabled={!supabaseReady}
              className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold disabled:opacity-40"
            >
              Reject
            </button>
            <button
              type="submit"
              name="status"
              value="archived"
              disabled={!supabaseReady}
              className="px-3.5 py-2 rounded-xl bg-stone-200 text-stone-800 text-xs font-semibold disabled:opacity-40"
            >
              Archive
            </button>
          </form>
        </div>
      ))}
    </div>
  );
}
