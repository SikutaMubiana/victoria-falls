import Link from "next/link";
import { redirect } from "next/navigation";
import {
  DollarSign,
  CalendarClock,
  Layers,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_BOOKINGS,
  DEMO_LISTINGS,
  DEMO_PROVIDER_BUSINESS,
} from "@/lib/demo-dashboards";
import { formatCurrency } from "@/lib/pricing";

export default async function ProviderOverviewPage() {
  const supabaseReady = isSupabaseConfigured();

  let business = DEMO_PROVIDER_BUSINESS as {
    id: string;
    business_name: string;
    tagline: string;
    address: string;
  };
  let listingsCount = DEMO_LISTINGS.filter(
    (l) => l.business_id === DEMO_PROVIDER_BUSINESS.id
  ).length;
  let bookings: {
    id: string;
    booking_reference: string;
    status: string;
    total_price: number;
    provider_payout: number;
    currency: string;
    start_date: string;
    guest_name: string;
  }[] = DEMO_BOOKINGS.map((b) => ({
    id: b.id,
    booking_reference: b.booking_reference,
    status: b.status,
    total_price: b.total_price,
    provider_payout: b.provider_payout,
    currency: b.currency,
    start_date: b.start_date,
    guest_name: b.guest_name,
  }));

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;

    const supabase = await createServerSupabaseClient();
    const { data: biz } = await supabase
      .from("businesses")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!biz) {
      redirect("/provider/onboarding");
    }
    business = biz;

    const [listingsRes, bookingsRes] = await Promise.all([
      supabase
        .from("listings")
        .select("id")
        .eq("business_id", biz.id),
      supabase
        .from("bookings")
        .select(
          "id, booking_reference, status, total_price, provider_payout, currency, start_date, guest_name"
        )
        .eq("business_id", biz.id)
        .order("created_at", { ascending: false }),
    ]);

    listingsCount = (listingsRes.data ?? []).length;
    bookings = (bookingsRes.data ?? []).map((b) => ({
      ...b,
      total_price: Number(b.total_price),
      provider_payout: Number(b.provider_payout),
    }));
  }

  const confirmedBookings = bookings.filter((b) =>
    ["confirmed", "completed"].includes(b.status)
  );
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const grossRevenue = confirmedBookings.reduce((sum, b) => sum + b.total_price, 0);
  const netPayout = confirmedBookings.reduce((sum, b) => sum + b.provider_payout, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
              {business.business_name}
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              {business.tagline || business.address}
            </p>
          </div>
          <Link
            href="/provider/listings"
            className="px-4 py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            Manage Listings
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-2xl bg-mist-50 border border-mist-200">
            <Layers className="w-4 h-4 text-zambezi-700 mb-2" />
            <p className="text-2xl font-bold text-stone-900">{listingsCount}</p>
            <p className="text-xs text-stone-600">Active / Submitted Listings</p>
          </div>
          <div className="p-4 rounded-2xl bg-mist-50 border border-mist-200">
            <CalendarClock className="w-4 h-4 text-sunset-600 mb-2" />
            <p className="text-2xl font-bold text-stone-900">{pendingCount}</p>
            <p className="text-xs text-stone-600">Pending Requests</p>
          </div>
          <div className="p-4 rounded-2xl bg-mist-50 border border-mist-200">
            <DollarSign className="w-4 h-4 text-zambezi-700 mb-2" />
            <p className="text-2xl font-bold text-stone-900">
              {formatCurrency(grossRevenue)}
            </p>
            <p className="text-xs text-stone-600">Confirmed Gross Value</p>
          </div>
          <div className="p-4 rounded-2xl bg-mist-50 border border-mist-200">
            <CheckCircle2 className="w-4 h-4 text-zambezi-700 mb-2" />
            <p className="text-2xl font-bold text-stone-900">
              {formatCurrency(netPayout)}
            </p>
            <p className="text-xs text-stone-600">Net Provider Payout</p>
          </div>
        </div>
      </div>

      {/* Recent Incoming Bookings */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-stone-900">Recent Bookings</h2>
          <Link
            href="/provider/bookings"
            className="text-xs font-semibold text-zambezi-800 hover:underline"
          >
            Manage all
          </Link>
        </div>
        {bookings.length === 0 ? (
          <p className="text-sm text-stone-600">
            No bookings received yet. Once your business is verified and listings are published, tourist booking requests will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 6).map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl border border-mist-200 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-mono text-xs text-stone-500">
                    {b.booking_reference}
                  </p>
                  <p className="font-semibold text-stone-900">{b.guest_name}</p>
                  <p className="text-xs text-stone-500">Visit date: {b.start_date}</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
                    {b.status}
                  </span>
                  <p className="font-bold text-stone-900 mt-1">
                    {formatCurrency(b.provider_payout, b.currency)} payout
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
