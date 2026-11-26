import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_ADMIN_BUSINESSES,
  DEMO_ADMIN_USERS,
  DEMO_BOOKINGS,
  DEMO_COMPLAINTS,
  DEMO_LISTINGS,
} from "@/lib/demo-dashboards";
import { formatCurrency } from "@/lib/pricing";

export default async function AdminOverviewPage() {
  const supabaseReady = isSupabaseConfigured();

  let totalUsers = DEMO_ADMIN_USERS.length;
  let pendingProviders = DEMO_ADMIN_BUSINESSES.filter(
    (b) => b.verification_status === "pending"
  ).length;
  let pendingListings = 0;
  let openComplaints = DEMO_COMPLAINTS.filter((c) => c.status === "open").length;
  let grossVolume = DEMO_BOOKINGS.filter((b) =>
    ["confirmed", "completed"].includes(b.status)
  ).reduce((s, b) => s + b.total_price, 0);
  let commissionRevenue = DEMO_BOOKINGS.filter((b) =>
    ["confirmed", "completed"].includes(b.status)
  ).reduce((s, b) => s + b.commission_amount, 0);
  let publishedListings = DEMO_LISTINGS.length;

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const [
      usersCount,
      pendingProvidersCount,
      pendingListingsCount,
      publishedCount,
      openComplaintsCount,
      bookingsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("businesses")
        .select("id", { count: "exact", head: true })
        .in("verification_status", ["pending", "under_review"]),
      supabase
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
      supabase
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("complaints")
        .select("id", { count: "exact", head: true })
        .in("status", ["open", "investigating"]),
      supabase.from("bookings").select("total_price, commission_amount, status"),
    ]);

    totalUsers = usersCount.count ?? 0;
    pendingProviders = pendingProvidersCount.count ?? 0;
    pendingListings = pendingListingsCount.count ?? 0;
    publishedListings = publishedCount.count ?? 0;
    openComplaints = openComplaintsCount.count ?? 0;

    const active = (bookingsRes.data ?? []).filter((b) =>
      ["confirmed", "completed"].includes(b.status)
    );
    grossVolume = active.reduce((s, b) => s + Number(b.total_price), 0);
    commissionRevenue = active.reduce((s, b) => s + Number(b.commission_amount), 0);
  }

  const cards = [
    { label: "Total Registered Users", value: String(totalUsers), href: "/admin/users" },
    { label: "Pending Provider Verifications", value: String(pendingProviders), href: "/admin/providers" },
    { label: "Listings Awaiting Moderation", value: String(pendingListings), href: "/admin/listings" },
    { label: "Published Listings", value: String(publishedListings), href: "/admin/listings" },
    { label: "Open Complaints", value: String(openComplaints), href: "/admin/reviews" },
    { label: "Confirmed Booking Volume", value: formatCurrency(grossVolume), href: "/admin/bookings" },
    { label: "Platform Commission Earned", value: formatCurrency(commissionRevenue), href: "/admin/bookings" },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
          Marketplace Operations & Reports
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Operational snapshot across Victoria Falls tourists, Livingstone providers, moderation queues, and commissions.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {cards.map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className="p-5 rounded-2xl bg-mist-50 border border-mist-200 hover:border-zambezi-600/40 transition-colors"
            >
              <p className="text-xs font-medium text-stone-600">{c.label}</p>
              <p className="text-2xl font-bold text-zambezi-950 mt-2">{c.value}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
