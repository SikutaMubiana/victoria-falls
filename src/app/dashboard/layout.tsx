import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_USER_PROFILE } from "@/lib/demo-dashboards";
import { PortalNavLinks } from "@/components/layout/PortalNavLinks";
import { DashboardPreviewNotice } from "@/components/ui/DashboardPreviewNotice";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseReady = isSupabaseConfigured();
  let activeName = DEMO_USER_PROFILE.full_name;
  let activeEmail = DEMO_USER_PROFILE.email;

  if (supabaseReady) {
    const { user, profile } = await getCurrentUserAndProfile();
    if (!user) {
      redirect("/login?next=/dashboard");
    }
    if (profile && !profile.is_active) {
      redirect("/");
    }
    activeName = profile?.full_name || user.email || "Traveller";
    activeEmail = user.email || "";
  }

  const navItems = [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/bookings", label: "My Bookings" },
    { href: "/dashboard/wishlists", label: "Saved Wishlists" },
    { href: "/dashboard/itineraries", label: "Trip Itineraries" },
    { href: "/dashboard/profile", label: "Profile & Support" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {!supabaseReady && <DashboardPreviewNotice portalName="User Dashboard" />}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-mist-200 p-5 lg:sticky lg:top-24 shadow-xs">
            <div className="pb-4 mb-4 border-b border-mist-200">
              <p className="text-xs uppercase tracking-wider text-zambezi-700 font-semibold">
                Traveller Dashboard
              </p>
              <p className="font-bold text-stone-900 truncate mt-0.5">
                {activeName}
              </p>
              <p className="text-xs text-stone-500 truncate">{activeEmail}</p>
            </div>
            <PortalNavLinks items={navItems} variant="light" />
          </div>
        </aside>

        <div className="lg:col-span-3">{children}</div>
      </div>
    </div>
  );
}
