import { getCurrentUserAndProfile } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_USER_PROFILE } from "@/lib/demo-dashboards";
import {
  updateProfileAction,
  submitComplaintAction,
} from "@/app/actions/marketplace";

export default async function ProfilePage() {
  const supabaseReady = isSupabaseConfigured();
  let profile = DEMO_USER_PROFILE as {
    full_name: string;
    phone: string | null;
    country: string | null;
  };

  if (supabaseReady) {
    const res = await getCurrentUserAndProfile();
    if (!res.profile) return null;
    profile = res.profile;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900 mb-1">Account Profile</h1>
        <p className="text-sm text-stone-600 mb-6">
          Keep your contact details up to date for Livingstone pickup coordination.
        </p>

        <form
          action={async (fd) => {
            "use server";
            await updateProfileAction(fd);
          }}
          className="space-y-4 max-w-xl"
        >
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Full Name
            </label>
            <input
              name="fullName"
              defaultValue={profile.full_name}
              required
              disabled={!supabaseReady}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Phone / WhatsApp
              </label>
              <input
                name="phone"
                defaultValue={profile.phone || ""}
                disabled={!supabaseReady}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Country of Residence
              </label>
              <input
                name="country"
                defaultValue={profile.country || ""}
                disabled={!supabaseReady}
                placeholder="e.g. Zambia, United Kingdom"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Save Profile" : "Connect Supabase to Save"}
          </button>
        </form>
      </div>

      {/* Support / Complaint Filing */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h2 className="text-xl font-bold text-stone-900 mb-1">
          Report an Issue or Complaint
        </h2>
        <p className="text-sm text-stone-600 mb-5">
          Need assistance with a booking or service provider? Our Livingstone platform team reviews every report.
        </p>

        <form
          action={async (fd) => {
            "use server";
            await submitComplaintAction(fd);
          }}
          className="space-y-3 max-w-xl"
        >
          <input
            name="subject"
            required
            disabled={!supabaseReady}
            placeholder="Subject"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
          <textarea
            name="description"
            required
            disabled={!supabaseReady}
            rows={3}
            placeholder="Describe the issue clearly..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Submit Support Ticket" : "Connect Supabase to Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}
