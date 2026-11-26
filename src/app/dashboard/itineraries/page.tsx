import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_ITINERARIES } from "@/lib/demo-dashboards";
import {
  createItineraryAction,
  addItineraryItemAction,
} from "@/app/actions/marketplace";

export default async function ItinerariesPage() {
  const supabaseReady = isSupabaseConfigured();
  let plans = DEMO_ITINERARIES;

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;

    const supabase = await createServerSupabaseClient();
    const { data: itineraries } = await supabase
      .from("itineraries")
      .select("*, items:itinerary_items(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    plans = (itineraries ?? []) as unknown as typeof DEMO_ITINERARIES;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">
          Victoria Falls Travel Itinerary Planner
        </h1>
        <p className="text-sm text-stone-600 mt-1 mb-6">
          Organize your Livingstone flights, lodges, Falls walks, river cruises, and day trips day-by-day.
        </p>

        <form
          action={async (fd) => {
            "use server";
            await createItineraryAction(fd);
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-mist-50 p-4 rounded-2xl border border-mist-200"
        >
          <input
            name="title"
            required
            disabled={!supabaseReady}
            placeholder="Trip Title (e.g. 4 Days in Livingstone)"
            className="sm:col-span-3 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-60"
          />
          <input
            type="date"
            name="startDate"
            disabled={!supabaseReady}
            className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-60"
          />
          <input
            type="date"
            name="endDate"
            disabled={!supabaseReady}
            className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-4 py-2 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Create Itinerary" : "Connect Supabase to Save"}
          </button>
        </form>
      </div>

      {plans.map((plan) => {
        const items = [...(plan.items ?? [])].sort(
          (a, b) => a.day_number - b.day_number
        );

        return (
          <div
            key={plan.id}
            className="bg-white rounded-3xl border border-mist-200 p-6 space-y-4 shadow-xs"
          >
            <div>
              <h2 className="text-xl font-bold text-stone-900">{plan.title}</h2>
              {(plan.start_date || plan.end_date) && (
                <p className="text-xs text-stone-500 mt-0.5">
                  {plan.start_date} {plan.end_date ? `→ ${plan.end_date}` : ""}
                </p>
              )}
            </div>

            {items.length > 0 ? (
              <ul className="space-y-2">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="p-3.5 rounded-xl bg-mist-50 border border-mist-200 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-zambezi-800 mr-2">
                        Day {item.day_number}
                      </span>
                      <span className="font-medium text-stone-900">
                        {item.custom_title}
                      </span>
                      {item.notes && (
                        <p className="text-xs text-stone-500 mt-0.5">{item.notes}</p>
                      )}
                    </div>
                    {item.scheduled_time && (
                      <span className="text-xs font-mono text-stone-600 shrink-0">
                        {item.scheduled_time}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-stone-500">No activities scheduled yet.</p>
            )}

            <form
              action={async (fd) => {
                "use server";
                await addItineraryItemAction(fd);
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 border-t border-mist-200"
            >
              <input type="hidden" name="itineraryId" value={plan.id} />
              <input
                type="number"
                name="dayNumber"
                min={1}
                defaultValue={1}
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                placeholder="Day #"
              />
              <input
                type="text"
                name="scheduledTime"
                disabled={!supabaseReady}
                placeholder="Time (e.g. 09:00)"
                className="px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
              />
              <input
                type="text"
                name="customTitle"
                required
                disabled={!supabaseReady}
                placeholder="Activity (e.g. Rainforest Walk)"
                className="px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
              />
              <button
                type="submit"
                disabled={!supabaseReady}
                className="px-3 py-2 rounded-xl bg-sunset-600 text-white text-xs font-semibold disabled:opacity-40"
              >
                Add Stop
              </button>
            </form>
          </div>
        );
      })}
    </div>
  );
}
