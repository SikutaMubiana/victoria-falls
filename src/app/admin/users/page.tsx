import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_ADMIN_USERS } from "@/lib/demo-dashboards";
import { updateUserRoleOrStatusAction } from "@/app/actions/admin";

export default async function AdminUsersPage() {
  const supabaseReady = isSupabaseConfigured();
  let users = DEMO_ADMIN_USERS;

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, is_active")
      .order("created_at", { ascending: false });
    users = data ?? [];
  }

  return (
    <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-6 shadow-xs">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">User Management</h1>
        <p className="text-sm text-stone-600">
          Manage user roles (Tourist, Service Provider, Administrator) and account status.
        </p>
      </div>

      <div className="space-y-3">
        {users.map((u) => (
          <form
            key={u.id}
            action={async (fd) => {
              "use server";
              await updateUserRoleOrStatusAction(fd);
            }}
            className="p-4 rounded-2xl border border-mist-200 flex flex-wrap items-center justify-between gap-3"
          >
            <input type="hidden" name="userId" value={u.id} />
            <div>
              <p className="font-semibold text-sm text-stone-900">
                {u.full_name || "Unnamed User"}
              </p>
              <p className="text-xs text-stone-500">{u.email}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                name="role"
                defaultValue={u.role}
                disabled={!supabaseReady}
                className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs bg-white disabled:bg-mist-50"
              >
                <option value="tourist">Tourist</option>
                <option value="provider">Provider</option>
                <option value="admin">Admin</option>
              </select>
              <select
                name="isActive"
                defaultValue={String(u.is_active)}
                disabled={!supabaseReady}
                className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs bg-white disabled:bg-mist-50"
              >
                <option value="true">Active</option>
                <option value="false">Suspended</option>
              </select>
              <button
                type="submit"
                disabled={!supabaseReady}
                className="px-3.5 py-1.5 rounded-lg bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
              >
                Save
              </button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}
