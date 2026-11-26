import Link from "next/link";
import { QrCode } from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_BOOKINGS, DEMO_USER_PROFILE } from "@/lib/demo-dashboards";
import { formatCurrency } from "@/lib/pricing";
import {
  cancelBookingAction,
  sendBookingMessageAction,
  submitReviewAction,
} from "@/app/actions/marketplace";

export default async function TouristBookingsPage() {
  const supabaseReady = isSupabaseConfigured();
  let currentUserId = DEMO_USER_PROFILE.id;
  let rows: typeof DEMO_BOOKINGS = DEMO_BOOKINGS;

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;
    currentUserId = user.id;

    const supabase = await createServerSupabaseClient();
    const { data: bookings } = await supabase
      .from("bookings")
      .select(
        `
        *,
        listing:listings(id, slug, title, location_area),
        business:businesses(business_name, contact_phone),
        messages(id, body, sender_id, created_at),
        reviews(id, rating, title, comment)
      `
      )
      .eq("tourist_id", user.id)
      .order("created_at", { ascending: false });

    rows = (bookings ?? []) as unknown as typeof DEMO_BOOKINGS;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">My Bookings</h1>
        <p className="text-sm text-stone-600 mt-1">
          Track booking requests, message your Livingstone provider, or submit a verified review after your trip.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white rounded-3xl border border-mist-200 p-10 text-center text-sm text-stone-600">
          You have not placed any booking requests yet.
        </div>
      ) : (
        rows.map((b) => {
          const listing = b.listing;
          const business = b.business;
          const msgs = b.messages ?? [];
          const hasReview = Array.isArray(b.reviews) && b.reviews.length > 0;

          return (
            <div
              key={b.id}
              className="bg-white rounded-3xl border border-mist-200 p-6 space-y-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-mist-200 pb-4">
                <div>
                  <span className="text-xs font-mono text-stone-500">
                    Ref: {b.booking_reference}
                  </span>
                  <h2 className="text-lg font-bold text-stone-900 mt-0.5">
                    {listing?.title || "Service Booking"}
                  </h2>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Provider: {business?.business_name} · Date: {b.start_date}
                    {b.end_date ? ` → ${b.end_date}` : ""} · Qty: {b.quantity}
                  </p>
                </div>

                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
                    {b.status}
                  </span>
                  <p className="text-lg font-bold text-stone-900 mt-1">
                    {formatCurrency(Number(b.total_price), b.currency)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
                    <Link
                      href={`/dashboard/bookings/${b.id}/voucher`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zambezi-50 text-zambezi-900 border border-zambezi-600/20 text-xs font-semibold hover:bg-zambezi-100"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR Voucher
                    </Link>
                    {["pending", "confirmed"].includes(b.status) && (
                      <form
                        action={async () => {
                          "use server";
                          await cancelBookingAction(b.id);
                        }}
                      >
                        <button
                          type="submit"
                          disabled={!supabaseReady}
                          className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-40 disabled:no-underline"
                        >
                          {supabaseReady ? "Cancel Booking" : "Connect Supabase to Cancel"}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>

              {b.provider_response_note && (
                <div className="p-3.5 rounded-xl bg-zambezi-50 text-xs text-zambezi-950">
                  <strong>Provider Note:</strong> {b.provider_response_note}
                </div>
              )}

              {/* Direct Messages */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Messages with Provider
                </h3>
                {msgs.length > 0 && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto bg-mist-50 p-3 rounded-xl border border-mist-200">
                    {msgs.map((m) => (
                      <p key={m.id} className="text-xs text-stone-700">
                        <strong className="text-stone-900">
                          {m.sender_id === currentUserId
                            ? "You"
                            : business?.business_name}
                          :
                        </strong>{" "}
                        {m.body}
                      </p>
                    ))}
                  </div>
                )}
                <form
                  action={async (fd) => {
                    "use server";
                    await sendBookingMessageAction(fd);
                  }}
                  className="flex gap-2"
                >
                  <input type="hidden" name="bookingId" value={b.id} />
                  <input
                    type="text"
                    name="body"
                    required
                    disabled={!supabaseReady}
                    placeholder={
                      supabaseReady
                        ? "Ask about pickup time or special requests..."
                        : "Connect Supabase to send live messages"
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                  />
                  <button
                    type="submit"
                    disabled={!supabaseReady}
                    className="px-4 py-2 rounded-xl bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    Send
                  </button>
                </form>
              </div>

              {/* Verified Review Form */}
              {["confirmed", "completed"].includes(b.status) && !hasReview && listing && (
                <form
                  action={async (fd) => {
                    "use server";
                    await submitReviewAction(fd);
                  }}
                  className="pt-4 border-t border-mist-200 space-y-3"
                >
                  <h3 className="text-sm font-bold text-stone-900">
                    Leave a Verified Review
                  </h3>
                  <input type="hidden" name="bookingId" value={b.id} />
                  <input type="hidden" name="listingId" value={listing.id} />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      name="rating"
                      defaultValue="5"
                      disabled={!supabaseReady}
                      className="px-3 py-2 rounded-xl border border-stone-300 text-xs bg-white disabled:bg-mist-50"
                    >
                      <option value="5">5 — Exceptional</option>
                      <option value="4">4 — Great</option>
                      <option value="3">3 — Good</option>
                      <option value="2">2 — Fair</option>
                      <option value="1">1 — Poor</option>
                    </select>
                    <input
                      name="title"
                      required
                      disabled={!supabaseReady}
                      placeholder="Review headline"
                      className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                    />
                  </div>
                  <textarea
                    name="comment"
                    required
                    disabled={!supabaseReady}
                    rows={2}
                    placeholder="Share honest feedback about your experience..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                  />
                  <button
                    type="submit"
                    disabled={!supabaseReady}
                    className="px-4 py-2 rounded-xl bg-sunset-600 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    {supabaseReady
                      ? "Publish Verified Review"
                      : "Connect Supabase to Submit Review"}
                  </button>
                </form>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
