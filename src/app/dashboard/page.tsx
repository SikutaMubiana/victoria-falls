import Link from "next/link";
import { CalendarCheck, Heart, Map, ArrowRight, Bell, Compass } from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_BOOKINGS,
  DEMO_ITINERARIES,
  DEMO_NOTIFICATIONS,
  DEMO_USER_PROFILE,
  DEMO_WISHLISTS,
} from "@/lib/demo-dashboards";
import { formatCurrency } from "@/lib/pricing";

export default async function TouristDashboardPage() {
  const supabaseReady = isSupabaseConfigured();

  let displayName = DEMO_USER_PROFILE.full_name;
  let bookings: {
    id: string;
    booking_reference: string;
    start_date: string;
    status: string;
    total_price: number;
    currency: string;
    listingTitle: string;
  }[] = DEMO_BOOKINGS.map((b) => ({
    id: b.id,
    booking_reference: b.booking_reference,
    start_date: b.start_date,
    status: b.status,
    total_price: b.total_price,
    currency: b.currency,
    listingTitle: b.listing.title,
  }));
  let wishlistCount = DEMO_WISHLISTS.length;
  let itineraryCount = DEMO_ITINERARIES.length;
  let notifications = DEMO_NOTIFICATIONS;

  if (supabaseReady) {
    const { user, profile } = await getCurrentUserAndProfile();
    if (!user) return null;
    displayName = profile?.full_name || "Traveller";

    const supabase = await createServerSupabaseClient();
    const [bookingsRes, wishlistRes, itineraryRes, notifRes] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, listing:listings(title, slug)")
        .eq("tourist_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("wishlists")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("itineraries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    bookings = (bookingsRes.data ?? []).map((b) => ({
      id: b.id,
      booking_reference: b.booking_reference,
      start_date: b.start_date,
      status: b.status,
      total_price: Number(b.total_price),
      currency: b.currency,
      listingTitle:
        (b.listing as { title?: string } | null)?.title || "Service Booking",
    }));
    wishlistCount = wishlistRes.count ?? 0;
    itineraryCount = itineraryRes.count ?? 0;
    notifications = notifRes.data ?? [];
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              Manage your Victoria Falls bookings, saved favourites, and Livingstone travel itineraries.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold transition-colors"
          >
            <Compass className="w-4 h-4" />
            Explore Experiences
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <Link
            href="/dashboard/bookings"
            className="p-5 rounded-2xl bg-mist-50 border border-mist-200 hover:border-zambezi-600/40 transition-colors"
          >
            <CalendarCheck className="w-5 h-5 text-zambezi-700 mb-2" />
            <p className="text-2xl font-bold text-stone-900">{bookings.length}</p>
            <p className="text-xs text-stone-600">Recent Bookings</p>
          </Link>
          <Link
            href="/dashboard/wishlists"
            className="p-5 rounded-2xl bg-mist-50 border border-mist-200 hover:border-zambezi-600/40 transition-colors"
          >
            <Heart className="w-5 h-5 text-sunset-600 mb-2" />
            <p className="text-2xl font-bold text-stone-900">{wishlistCount}</p>
            <p className="text-xs text-stone-600">Saved Wishlists</p>
          </Link>
          <Link
            href="/dashboard/itineraries"
            className="p-5 rounded-2xl bg-mist-50 border border-mist-200 hover:border-zambezi-600/40 transition-colors"
          >
            <Map className="w-5 h-5 text-zambezi-700 mb-2" />
            <p className="text-2xl font-bold text-stone-900">{itineraryCount}</p>
            <p className="text-xs text-stone-600">Trip Itineraries</p>
          </Link>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-stone-900">Recent Bookings</h2>
          <Link
            href="/dashboard/bookings"
            className="text-xs font-semibold text-zambezi-800 hover:underline inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {bookings.length === 0 ? (
          <div className="text-center py-8 bg-mist-50 rounded-2xl border border-mist-200">
            <p className="text-sm text-stone-600 mb-3">
              You have no Victoria Falls bookings yet.
            </p>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zambezi-800 text-white text-xs font-semibold"
            >
              Explore Experiences
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl border border-mist-200 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-mono text-stone-500">
                    {b.booking_reference}
                  </p>
                  <p className="font-semibold text-stone-900">{b.listingTitle}</p>
                  <p className="text-xs text-stone-500">Date: {b.start_date}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                      b.status === "confirmed"
                        ? "bg-zambezi-100 text-zambezi-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {b.status}
                  </span>
                  <p className="text-sm font-bold text-stone-900 mt-1">
                    {formatCurrency(b.total_price, b.currency)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="bg-white rounded-3xl border border-mist-200 p-6 shadow-xs">
        <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2 mb-3">
          <Bell className="w-4 h-4 text-zambezi-700" />
          Notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="text-sm text-stone-500">No new notifications.</p>
        ) : (
          <ul className="space-y-2.5">
            {notifications.map((n) => (
              <li
                key={n.id}
                className="p-3.5 rounded-xl bg-mist-50 border border-mist-200 text-sm"
              >
                <p className="font-semibold text-stone-900">{n.title}</p>
                <p className="text-stone-600 text-xs mt-0.5">{n.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
