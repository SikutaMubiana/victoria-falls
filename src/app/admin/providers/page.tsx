import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_ADMIN_BUSINESSES } from "@/lib/demo-dashboards";
import { reviewBusinessVerificationAction } from "@/app/actions/admin";

export default async function AdminProvidersPage() {
  const supabaseReady = isSupabaseConfigured();
  let businesses = DEMO_ADMIN_BUSINESSES;

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("businesses")
      .select("*, documents:business_documents(id, document_type, file_name)")
      .order("created_at", { ascending: false });
    businesses = (data ?? []) as unknown as typeof DEMO_ADMIN_BUSINESSES;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">
          Provider Management & Verification
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Verify PACRA/ZTA registration credentials before granting verified local operator status.
        </p>
      </div>

      {businesses.length === 0 ? (
        <div className="bg-white rounded-3xl border border-mist-200 p-10 text-center text-sm text-stone-600">
          No businesses registered yet.
        </div>
      ) : (
        businesses.map((biz) => {
          const docs = biz.documents ?? [];
          return (
            <div
              key={biz.id}
              className="bg-white rounded-3xl border border-mist-200 p-6 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-stone-900">
                    {biz.business_name}
                  </h2>
                  <p className="text-xs text-stone-600">
                    {biz.business_type} · {biz.contact_email} · {biz.contact_phone}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    License / Reg #: {biz.registration_number || "Not provided"} ·{" "}
                    {biz.address}
                  </p>
                </div>
                <span className="h-fit px-3 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
                  {biz.verification_status.replace("_", " ")}
                </span>
              </div>

              {docs.length > 0 && (
                <div className="text-xs bg-mist-50 border border-mist-200 p-3 rounded-xl">
                  <p className="font-semibold text-stone-700 mb-1">
                    Uploaded Verification Documents ({docs.length}):
                  </p>
                  <ul className="list-disc list-inside text-stone-600">
                    {docs.map((d) => (
                      <li key={d.id}>
                        {d.document_type}: {d.file_name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <form
                action={async (fd) => {
                  "use server";
                  await reviewBusinessVerificationAction(fd);
                }}
                className="flex flex-wrap gap-2 items-center pt-2 border-t border-mist-200"
              >
                <input type="hidden" name="businessId" value={biz.id} />
                <input
                  name="verificationNotes"
                  disabled={!supabaseReady}
                  defaultValue={biz.verification_notes || ""}
                  placeholder="Verification decision notes..."
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                />
                <button
                  type="submit"
                  name="verificationStatus"
                  value="verified"
                  disabled={!supabaseReady}
                  className="px-3.5 py-2 rounded-xl bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
                >
                  Approve & Verify
                </button>
                <button
                  type="submit"
                  name="verificationStatus"
                  value="rejected"
                  disabled={!supabaseReady}
                  className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold disabled:opacity-40"
                >
                  Reject
                </button>
                <button
                  type="submit"
                  name="verificationStatus"
                  value="suspended"
                  disabled={!supabaseReady}
                  className="px-3.5 py-2 rounded-xl bg-stone-200 text-stone-800 text-xs font-semibold disabled:opacity-40"
                >
                  Suspend
                </button>
              </form>
            </div>
          );
        })
      )}
    </div>
  );
}
