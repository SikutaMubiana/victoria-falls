import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_PROVIDER_BUSINESS } from "@/lib/demo-dashboards";
import { PortalNavLinks } from "@/components/layout/PortalNavLinks";
import { DashboardPreviewNotice } from "@/components/ui/DashboardPreviewNotice";

export default async function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseReady = isSupabaseConfigured();
  let business: { business_name: string; verification_status: string } | null = {
    business_name: DEMO_PROVIDER_BUSINESS.business_name,
    verification_status: DEMO_PROVIDER_BUSINESS.verification_status,
  };

  if (supabaseReady) {
    const { user, profile } = await getCurrentUserAndProfile();
    if (!user) {
      redirect("/login?next=/provider");
    }

    if (profile?.role !== "provider" && profile?.role !== "admin") {
      redirect("/dashboard");
    }

    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("businesses")
      .select("business_name, verification_status")
      .eq("owner_id", user.id)
      .maybeSingle();

    business = data;
  }

  const navItems = [
    { href: "/provider", label: "Overview & Revenue" },
    { href: "/provider/listings", label: "Listings, Pricing & Calendar" },
    { href: "/provider/bookings", label: "Booking Requests" },
    { href: "/provider/profile", label: "Business & Verification" },
    { href: "/provider/onboarding", label: "Business Onboarding" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {!supabaseReady && (
        <DashboardPreviewNotice portalName="Service Provider Dashboard" />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-mist-200 p-5 lg:sticky lg:top-24 shadow-xs">
            <div className="pb-4 mb-4 border-b border-mist-200">
              <p className="text-xs uppercase tracking-wider text-sunset-600 font-semibold">
                Provider Portal
              </p>
              <p className="font-bold text-stone-900 truncate mt-0.5">
                {business?.business_name || "Complete Onboarding"}
              </p>
              {business ? (
                <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-zambezi-100 text-zambezi-900">
                  Status: {business.verification_status.replace("_", " ")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 mt-1.5 text-xs text-amber-800">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Business not registered yet
                </span>
              )}
            </div>
            <PortalNavLinks items={navItems} variant="light" />
          </div>
        </aside>

        <div className="lg:col-span-3">{children}</div>
      </div>
    </div>
  );
}
