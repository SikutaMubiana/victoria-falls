import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_AUDIT_LOGS } from "@/lib/demo-dashboards";
import { updatePlatformSettingAction } from "@/app/actions/admin";
import { ChangePasswordCard } from "@/components/admin/ChangePasswordCard";

export default async function AdminSettingsPage() {
  const supabaseReady = isSupabaseConfigured();
  let commissionRate = 10;
  let supportEmail = "support@victoriafalls.com";
  let supportPhone = "+260 97 123 4567";
  let auditLogs = DEMO_AUDIT_LOGS;

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const [settingsRes, auditRes] = await Promise.all([
      supabase.from("platform_settings").select("*"),
      supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    const map = new Map(
      (settingsRes.data ?? []).map((s) => [s.key, s.value])
    );
    commissionRate = Number(map.get("commission_rate") ?? 10);
    supportEmail = String(map.get("support_email") ?? supportEmail);
    supportPhone = String(map.get("support_phone") ?? supportPhone);
    auditLogs = auditRes.data ?? [];
  }

  return (
    <div className="space-y-6">
      <ChangePasswordCard supabaseReady={supabaseReady} />

      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900 mb-1">
          Platform Settings
        </h1>
        <p className="text-sm text-stone-600 mb-6">
          Configure marketplace commission rates and visitor support contact details.
        </p>

        <form
          action={async (fd) => {
            "use server";
            await updatePlatformSettingAction(fd);
          }}
          className="space-y-4 max-w-lg"
        >
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Default Platform Commission (%)
            </label>
            <input
              type="number"
              name="commissionRate"
              min={0}
              max={40}
              step="0.5"
              disabled={!supabaseReady}
              defaultValue={commissionRate}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Support Email
            </label>
            <input
              type="email"
              name="supportEmail"
              disabled={!supabaseReady}
              defaultValue={supportEmail}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Support Phone
            </label>
            <input
              type="text"
              name="supportPhone"
              disabled={!supabaseReady}
              defaultValue={supportPhone}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm disabled:bg-mist-50"
            />
          </div>
          <button
            type="submit"
            disabled={!supabaseReady}
            className="px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold disabled:opacity-40"
          >
            {supabaseReady ? "Save Settings" : "Connect Supabase to Save"}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h2 className="text-xl font-bold text-stone-900 mb-4">
          Recent Administrator Audit Log
        </h2>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-stone-500">No audit entries recorded yet.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {auditLogs.map((log) => (
              <li
                key={log.id}
                className="p-3 rounded-xl bg-mist-50 border border-mist-200 flex justify-between gap-2"
              >
                <span>
                  <strong className="text-stone-900">{log.action}</strong> on{" "}
                  <span className="font-mono">{log.entity_type}</span> ({log.entity_id})
                </span>
                <span className="text-stone-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
