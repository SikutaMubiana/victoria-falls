import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { PortalNavLinks } from "@/components/layout/PortalNavLinks";
import { DashboardPreviewNotice } from "@/components/ui/DashboardPreviewNotice";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseReady = isSupabaseConfigured();
  let adminDisplay = "Demo Platform Admin";

  if (supabaseReady) {
    const { user, profile } = await getCurrentUserAndProfile();
    if (!user) redirect("/login?next=/admin");
    if (!profile || profile.role !== "admin" || !profile.is_active) {
      redirect("/dashboard");
    }
    adminDisplay = profile.full_name || profile.email;
  }

  const navItems = [
    { href: "/admin", label: "Analytics & Overview" },
    { href: "/admin/users", label: "User Management" },
    { href: "/admin/providers", label: "Provider Verification" },
    { href: "/admin/listings", label: "Listing Moderation" },
    { href: "/admin/bookings", label: "Bookings & Commissions" },
    { href: "/admin/categories", label: "Categories & Proposals" },
    { href: "/admin/reviews", label: "Reviews & Complaints" },
    { href: "/admin/settings", label: "Settings & Audit Logs" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {!supabaseReady && (
        <DashboardPreviewNotice portalName="Platform Administration Dashboard" />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <div className="bg-zambezi-950 text-white rounded-2xl p-5 lg:sticky lg:top-24 shadow-sm">
            <div className="pb-4 mb-4 border-b border-zambezi-900">
              <p className="text-xs uppercase tracking-widest text-sunset-500 font-semibold">
                Administrator Console
              </p>
              <p className="font-bold truncate mt-0.5">{adminDisplay}</p>
            </div>
            <PortalNavLinks items={navItems} variant="dark" />
          </div>
        </aside>

        <div className="lg:col-span-3">{children}</div>
      </div>
    </div>
  );
}
