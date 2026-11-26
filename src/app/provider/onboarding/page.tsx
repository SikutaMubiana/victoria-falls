import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { upsertBusinessProfileAction } from "@/app/actions/provider";

export default function ProviderOnboardingPage() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-6 shadow-xs">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-sunset-600 mb-1">
          Step 1 · Business Registration
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
          Register Your Livingstone Tourism Business
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Tell international visitors about your lodge, tour company, transport fleet, restaurant, or guiding practice. An administrator will verify your credentials before live listings are published.
        </p>
      </div>

      <form
        action={async (fd) => {
          "use server";
          const res = await upsertBusinessProfileAction(fd);
          if (res.ok) redirect("/provider/profile");
        }}
        className="space-y-4 max-w-2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Business / Brand Name
            </label>
            <input
              name="businessName"
              required
              disabled={!supabaseReady}
              placeholder="e.g. Zambezi Horizon Safaris"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Business Type
            </label>
            <select
              name="businessType"
              disabled={!supabaseReady}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
            >
              <option value="operator">Tour / Activity Operator</option>
              <option value="lodge">Hotel / Lodge / Accommodation</option>
              <option value="transport">Transport & Transfer Company</option>
              <option value="restaurant">Restaurant / Dining</option>
              <option value="independent_guide">Independent Tour Guide / Photographer</option>
              <option value="company">Other Tourism Business</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Short Tagline
          </label>
          <input
            name="tagline"
            disabled={!supabaseReady}
            placeholder="e.g. Certified Livingstone guides for Zambezi safaris"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Business Description
          </label>
          <textarea
            name="description"
            required
            disabled={!supabaseReady}
            rows={4}
            placeholder="Describe your experience, safety standards, and services around Victoria Falls & Livingstone..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              PACRA / ZTA License Number (Optional)
            </label>
            <input
              name="registrationNumber"
              disabled={!supabaseReady}
              placeholder="e.g. ZTA-LVI-2026-001"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Physical Address in Livingstone
            </label>
            <input
              name="address"
              required
              disabled={!supabaseReady}
              defaultValue="Mosi-oa-Tunya Road, Livingstone, Zambia"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Business Email
            </label>
            <input
              type="email"
              name="contactEmail"
              required
              disabled={!supabaseReady}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Business Phone / WhatsApp
            </label>
            <input
              type="tel"
              name="contactPhone"
              required
              disabled={!supabaseReady}
              placeholder="+260 97 ..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!supabaseReady}
          className="px-6 py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold disabled:opacity-40"
        >
          {supabaseReady
            ? "Submit Business Registration"
            : "Connect Supabase to Register Business"}
        </button>
      </form>
    </div>
  );
}
