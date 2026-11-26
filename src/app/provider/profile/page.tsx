import { redirect } from "next/navigation";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCategories } from "@/lib/data";
import {
  DEMO_PROVIDER_BUSINESS,
  DEMO_PROVIDER_DOCS,
} from "@/lib/demo-dashboards";
import {
  upsertBusinessProfileAction,
  submitCategoryRequestAction,
} from "@/app/actions/provider";
import { VerificationDocUpload } from "@/components/provider/VerificationDocUpload";

export default async function ProviderProfilePage() {
  const supabaseReady = isSupabaseConfigured();
  const categories = await getCategories();

  let userId = DEMO_PROVIDER_BUSINESS.owner_id;
  let business = DEMO_PROVIDER_BUSINESS;
  let docs = DEMO_PROVIDER_DOCS;

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;
    userId = user.id;

    const supabase = await createServerSupabaseClient();
    const { data: biz } = await supabase
      .from("businesses")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!biz) redirect("/provider/onboarding");
    business = biz;

    const { data: docRows } = await supabase
      .from("business_documents")
      .select("*")
      .eq("business_id", biz.id)
      .order("uploaded_at", { ascending: false });

    docs = docRows ?? [];
  }

  return (
    <div className="space-y-6">
      {/* Verification Documents */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              Business Verification
            </h1>
            <p className="text-sm text-stone-600">
              Upload your PACRA certificate, ZTA tourism license, or guide ID for administrator verification.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
            {business.verification_status.replace("_", " ")}
          </span>
        </div>

        {business.verification_notes && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
            <strong>Admin Review Notes:</strong> {business.verification_notes}
          </div>
        )}

        {supabaseReady ? (
          <VerificationDocUpload businessId={business.id} userId={userId} />
        ) : (
          <div className="p-4 rounded-2xl bg-mist-50 border border-mist-200 text-xs text-stone-600">
            Private Supabase Storage document uploader (`verification-docs` bucket) activates automatically once Supabase is connected.
          </div>
        )}

        {docs.length > 0 && (
          <ul className="space-y-2 pt-2">
            {docs.map((d) => (
              <li
                key={d.id}
                className="px-3.5 py-2.5 rounded-xl bg-mist-50 border border-mist-200 flex items-center justify-between text-xs"
              >
                <span className="font-medium text-stone-800">{d.file_name}</span>
                <span className="uppercase text-stone-500">{d.document_type}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Business Profile Editor */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h2 className="text-xl font-bold text-stone-900 mb-4">
          Update Business Profile
        </h2>
        <form
          action={async (fd) => {
            "use server";
            await upsertBusinessProfileAction(fd);
          }}
          className="space-y-4 max-w-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              name="businessName"
              defaultValue={business.business_name}
              required
              disabled={!supabaseReady}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <select
              name="businessType"
              defaultValue={business.business_type}
              disabled={!supabaseReady}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
            >
              <option value="operator">Tour / Activity Operator</option>
              <option value="lodge">Hotel / Lodge / Accommodation</option>
              <option value="transport">Transport & Transfer Company</option>
              <option value="restaurant">Restaurant / Dining</option>
              <option value="independent_guide">Independent Tour Guide</option>
              <option value="company">Other Tourism Business</option>
            </select>
          </div>
          <input
            name="tagline"
            defaultValue={business.tagline}
            disabled={!supabaseReady}
            placeholder="Tagline"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
          <textarea
            name="description"
            defaultValue={business.description}
            required
            disabled={!supabaseReady}
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              name="contactEmail"
              defaultValue={business.contact_email}
              required
              disabled={!supabaseReady}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
            <input
              name="contactPhone"
              defaultValue={business.contact_phone}
              required
              disabled={!supabaseReady}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <input
            name="address"
            defaultValue={business.address}
            required
            disabled={!supabaseReady}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Save Changes" : "Connect Supabase to Save"}
          </button>
        </form>
      </div>

      {/* Propose New Category */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h2 className="text-xl font-bold text-stone-900 mb-1">
          Submit New Service Category for Approval
        </h2>
        <p className="text-sm text-stone-600 mb-4">
          Offer a unique Livingstone experience not listed yet? Propose a category or subcategory to platform administrators.
        </p>
        <form
          action={async (fd) => {
            "use server";
            await submitCategoryRequestAction(fd);
          }}
          className="space-y-3 max-w-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              name="parentCategoryId"
              disabled={!supabaseReady}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white disabled:bg-mist-50"
            >
              <option value="">New Top-Level Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Subcategory under: {c.name}
                </option>
              ))}
            </select>
            <input
              name="proposedName"
              required
              disabled={!supabaseReady}
              placeholder="Proposed Category Name"
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <textarea
            name="justification"
            required
            disabled={!supabaseReady}
            rows={2}
            placeholder="Briefly explain what services belong in this category..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
          />
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-5 py-2.5 rounded-xl bg-sunset-600 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Submit Proposal" : "Connect Supabase to Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}
