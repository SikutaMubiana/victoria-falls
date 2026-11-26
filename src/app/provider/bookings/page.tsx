import Link from "next/link";
import { redirect } from "next/navigation";
import { QrCode } from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_BOOKINGS, DEMO_PROVIDER_BUSINESS } from "@/lib/demo-dashboards";
import { updateProviderBookingStatusAction } from "@/app/actions/provider";
import { sendBookingMessageAction } from "@/app/actions/marketplace";
import { formatCurrency } from "@/lib/pricing";

export default async function ProviderBookingsPage() {
  const supabaseReady = isSupabaseConfigured();
  let currentUserId = DEMO_PROVIDER_BUSINESS.owner_id;
  let rows = DEMO_BOOKINGS;

  if (supabaseReady) {
    const { user } = await getCurrentUserAndProfile();
    if (!user) return null;
    currentUserId = user.id;

    const supabase = await createServerSupabaseClient();
    const { data: business } = await supabase
      .from("businesses")
      .select("id, business_name")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!business) redirect("/provider/onboarding");

    const { data: bookings } = await supabase
      .from("bookings")
      .select("*, listing:listings(title), messages(id, body, sender_id, created_at)")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false });

    rows = (bookings ?? []) as unknown as typeof DEMO_BOOKINGS;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">
          Incoming Booking Requests
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Confirm availability, decline unavailable dates, or communicate directly with guests.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white rounded-3xl border border-mist-200 p-10 text-center text-sm text-stone-600">
          No booking requests received yet.
        </div>
      ) : (
        rows.map((b) => {
          const listing = b.listing;
          const msgs = b.messages ?? [];

          return (
            <div
              key={b.id}
              className="bg-white rounded-3xl border border-mist-200 p-6 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap justify-between gap-4 border-b border-mist-200 pb-4">
                <div>
                  <p className="font-mono text-xs text-stone-500">
                    {b.booking_reference}
                  </p>
                  <h2 className="text-lg font-bold text-stone-900">
                    {listing?.title || "Service Booking"}
                  </h2>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Guest: <strong>{b.guest_name}</strong> ({b.guest_email} · {b.guest_phone})
                  </p>
                  <p className="text-xs text-stone-600">
                    Date: {b.start_date}
                    {b.end_date ? ` → ${b.end_date}` : ""} · Qty: {b.quantity}
                  </p>
                  {b.special_requests && (
                    <p className="text-xs text-amber-900 bg-amber-50 px-2.5 py-1.5 rounded-lg mt-2">
                      Note: {b.special_requests}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold capitalize bg-zambezi-100 text-zambezi-900">
                    {b.status}
                  </span>
                  <p className="text-base font-bold text-stone-900 mt-1">
                    Total: {formatCurrency(Number(b.total_price), b.currency)}
                  </p>
                  <p className="text-xs text-zambezi-700 font-medium">
                    Your Payout: {formatCurrency(Number(b.provider_payout), b.currency)}
                  </p>
                  <Link
                    href={`/dashboard/bookings/${b.id}/voucher`}
                    className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zambezi-50 text-zambezi-900 border border-zambezi-600/20 text-xs font-semibold hover:bg-zambezi-100"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    View QR Pass
                  </Link>
                </div>
              </div>

              {/* Status Action Controls */}
              <form
                action={async (fd) => {
                  "use server";
                  await updateProviderBookingStatusAction(fd);
                }}
                className="flex flex-wrap gap-2 items-center"
              >
                <input type="hidden" name="bookingId" value={b.id} />
                <input
                  name="providerNote"
                  disabled={!supabaseReady}
                  defaultValue={b.provider_response_note || ""}
                  placeholder="Optional pickup/confirmation note to guest..."
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                />
                <button
                  type="submit"
                  name="status"
                  value="confirmed"
                  disabled={!supabaseReady}
                  className="px-3.5 py-2 rounded-xl bg-zambezi-800 text-white text-xs font-semibold disabled:opacity-40"
                >
                  Confirm
                </button>
                <button
                  type="submit"
                  name="status"
                  value="completed"
                  disabled={!supabaseReady}
                  className="px-3.5 py-2 rounded-xl bg-stone-800 text-white text-xs font-semibold disabled:opacity-40"
                >
                  Mark Completed
                </button>
                <button
                  type="submit"
                  name="status"
                  value="declined"
                  disabled={!supabaseReady}
                  className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold disabled:opacity-40"
                >
                  Decline
                </button>
              </form>

              {/* Customer Chat */}
              <div className="pt-3 border-t border-mist-200 space-y-2">
                {msgs.length > 0 && (
                  <div className="bg-mist-50 p-3 rounded-xl space-y-1 text-xs border border-mist-200">
                    {msgs.map((m) => (
                      <p key={m.id}>
                        <strong>
                          {m.sender_id === currentUserId ? "You" : b.guest_name}:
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
                    name="body"
                    required
                    disabled={!supabaseReady}
                    placeholder={
                      supabaseReady
                        ? "Reply to customer..."
                        : "Connect Supabase to reply to customers"
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs disabled:bg-mist-50"
                  />
                  <button
                    type="submit"
                    disabled={!supabaseReady}
                    className="px-4 py-2 rounded-xl bg-sunset-600 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    Send Reply
                  </button>
                </form>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
