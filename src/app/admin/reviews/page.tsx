import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_COMPLAINTS } from "@/lib/demo-dashboards";
import {
  moderateReviewAction,
  resolveComplaintAction,
} from "@/app/actions/admin";

export default async function AdminReviewsComplaintsPage() {
  const supabaseReady = isSupabaseConfigured();
  let complaints = DEMO_COMPLAINTS;
  let reviews: {
    id: string;
    rating: number;
    comment: string;
    moderation_status: string;
    listingTitle: string;
  }[] = [];

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const [reviewsRes, complaintsRes] = await Promise.all([
      supabase
        .from("reviews")
        .select("*, listing:listings(title)")
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("complaints")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    complaints = (complaintsRes.data ?? []) as unknown as typeof DEMO_COMPLAINTS;
    reviews = (reviewsRes.data ?? []).map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      moderation_status: r.moderation_status,
      listingTitle: (r.listing as { title?: string } | null)?.title || "",
    }));
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-4 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">
          Complaints & Dispute Resolution
        </h1>
        {complaints.length === 0 ? (
          <p className="text-sm text-stone-500">No complaints reported.</p>
        ) : (
          complaints.map((c) => (
            <form
              key={c.id}
              action={async (fd) => {
                "use server";
                await resolveComplaintAction(fd);
              }}
              className="p-4 rounded-2xl border border-mist-200 space-y-3"
            >
              <input type="hidden" name="complaintId" value={c.id} />
              <div className="flex justify-between gap-2">
                <p className="font-bold text-stone-900">{c.subject}</p>
                <span className="text-xs font-semibold uppercase text-sunset-700">
                  {c.status}
                </span>
              </div>
              <p className="text-sm text-stone-600">{c.description}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  name="resolutionNotes"
                  disabled={!supabaseReady}
                  defaultValue={c.resolution_notes || ""}
                  placeholder="Resolution notes..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                />
                <button
                  type="submit"
                  name="status"
                  value="resolved"
                  disabled={!supabaseReady}
                  className="px-3.5 py-1.5 rounded-xl bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
                >
                  Mark Resolved
                </button>
                <button
                  type="submit"
                  name="status"
                  value="dismissed"
                  disabled={!supabaseReady}
                  className="px-3.5 py-1.5 rounded-xl bg-stone-200 text-stone-800 text-xs font-semibold disabled:opacity-40"
                >
                  Dismiss
                </button>
              </div>
            </form>
          ))
        )}
      </div>

      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-4 shadow-xs">
        <h2 className="text-xl font-bold text-stone-900">
          Verified Reviews Moderation
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-stone-500">
            No verified customer reviews submitted yet (zero fabricated reviews are shown).
          </p>
        ) : (
          reviews.map((r) => (
            <form
              key={r.id}
              action={async (fd) => {
                "use server";
                await moderateReviewAction(fd);
              }}
              className="p-4 rounded-2xl border border-mist-200 flex flex-wrap justify-between gap-3"
            >
              <input type="hidden" name="reviewId" value={r.id} />
              <div>
                <p className="font-semibold text-sm text-stone-900">
                  {r.listingTitle} — {r.rating}/5
                </p>
                <p className="text-xs text-stone-600">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  name="moderationStatus"
                  defaultValue={r.moderation_status}
                  disabled={!supabaseReady}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs bg-white"
                >
                  <option value="published">Published</option>
                  <option value="flagged">Flagged</option>
                  <option value="hidden">Hidden</option>
                </select>
                <button
                  type="submit"
                  disabled={!supabaseReady}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold disabled:opacity-40"
                >
                  Update
                </button>
              </div>
            </form>
          ))
        )}
      </div>
    </div>
  );
}
