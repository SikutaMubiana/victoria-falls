import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_CATEGORIES,
  DEMO_CATEGORY_REQUESTS,
} from "@/lib/demo-dashboards";
import {
  createCategoryAction,
  reviewCategoryRequestAction,
} from "@/app/actions/admin";

export default async function AdminCategoriesPage() {
  const supabaseReady = isSupabaseConfigured();
  let categories = DEMO_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    subcategories: c.subcategories ?? [],
  }));
  let requests = DEMO_CATEGORY_REQUESTS;

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const [catRes, reqRes] = await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug, subcategories(id, name)")
        .order("sort_order", { ascending: true }),
      supabase
        .from("category_requests")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    categories = (catRes.data ?? []) as unknown as typeof categories;
    requests = (reqRes.data ?? []) as unknown as typeof requests;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-4 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">
          Category Management
        </h1>
        <form
          action={async (fd) => {
            "use server";
            await createCategoryAction(fd);
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-mist-50 p-4 rounded-2xl border border-mist-200"
        >
          <input
            name="name"
            required
            disabled={!supabaseReady}
            placeholder="New Category Name"
            className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-60"
          />
          <input
            name="slug"
            disabled={!supabaseReady}
            placeholder="slug (optional)"
            className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-4 py-2 rounded-xl bg-zambezi-800 text-white text-sm font-semibold disabled:opacity-40"
          >
            Add Category
          </button>
          <input
            name="description"
            disabled={!supabaseReady}
            placeholder="Category description"
            className="sm:col-span-3 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-60"
          />
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-4 rounded-2xl border border-mist-200 bg-white"
            >
              <p className="font-bold text-stone-900">{cat.name}</p>
              <p className="text-xs text-stone-500 mb-2">/{cat.slug}</p>
              <p className="text-xs text-stone-600">
                {cat.subcategories.map((s) => s.name).join(", ") ||
                  "No subcategories"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Provider Category Proposals */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-4 shadow-xs">
        <h2 className="text-xl font-bold text-stone-900">
          Provider Category Proposals
        </h2>
        {requests.length === 0 ? (
          <p className="text-sm text-stone-500">No category proposals submitted.</p>
        ) : (
          requests.map((req) => (
            <form
              key={req.id}
              action={async (fd) => {
                "use server";
                await reviewCategoryRequestAction(fd);
              }}
              className="p-4 rounded-2xl border border-mist-200 flex flex-wrap items-center justify-between gap-3"
            >
              <input type="hidden" name="requestId" value={req.id} />
              <div>
                <p className="font-bold text-stone-900">{req.proposed_name}</p>
                <p className="text-xs text-stone-600">{req.justification}</p>
                <span className="inline-block mt-1 text-[11px] font-semibold uppercase text-zambezi-800">
                  Status: {req.status}
                </span>
              </div>
              {req.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    type="submit"
                    name="decision"
                    value="approved"
                    disabled={!supabaseReady}
                    className="px-3.5 py-2 rounded-xl bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    Approve & Create
                  </button>
                  <button
                    type="submit"
                    name="decision"
                    value="rejected"
                    disabled={!supabaseReady}
                    className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold disabled:opacity-40"
                  >
                    Reject
                  </button>
                </div>
              )}
            </form>
          ))
        )}
      </div>
    </div>
  );
}
