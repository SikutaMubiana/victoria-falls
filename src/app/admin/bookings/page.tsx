import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_BOOKINGS } from "@/lib/demo-dashboards";
import { formatCurrency } from "@/lib/pricing";

export default async function AdminBookingsPage() {
  const supabaseReady = isSupabaseConfigured();
  let rows = DEMO_BOOKINGS.map((b) => ({
    id: b.id,
    booking_reference: b.booking_reference,
    start_date: b.start_date,
    status: b.status,
    total_price: b.total_price,
    commission_rate: b.commission_rate,
    commission_amount: b.commission_amount,
    provider_payout: b.provider_payout,
    currency: b.currency,
    listingTitle: b.listing.title,
    businessName: b.business.business_name,
  }));

  if (supabaseReady) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("bookings")
      .select("*, listing:listings(title), business:businesses(business_name)")
      .order("created_at", { ascending: false })
      .limit(50);

    rows = (data ?? []).map((b) => ({
      id: b.id,
      booking_reference: b.booking_reference,
      start_date: b.start_date,
      status: b.status,
      total_price: Number(b.total_price),
      commission_rate: Number(b.commission_rate),
      commission_amount: Number(b.commission_amount),
      provider_payout: Number(b.provider_payout),
      currency: b.currency,
      listingTitle: (b.listing as { title?: string } | null)?.title || "",
      businessName:
        (b.business as { business_name?: string } | null)?.business_name || "",
    }));
  }

  return (
    <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-6 shadow-xs">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Booking & Commission Monitoring
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Full visibility into marketplace bookings, payment statuses, commission shares, and provider payouts.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="border-b border-mist-200 text-stone-500">
              <th className="py-3 pr-4">Reference</th>
              <th className="py-3 pr-4">Service & Provider</th>
              <th className="py-3 pr-4">Date</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4 text-right">Total</th>
              <th className="py-3 pr-4 text-right">Commission</th>
              <th className="py-3 text-right">Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-200">
            {rows.map((b) => (
              <tr key={b.id}>
                <td className="py-3 pr-4 font-mono text-xs">
                  {b.booking_reference}
                </td>
                <td className="py-3 pr-4">
                  <p className="font-semibold text-stone-900">{b.listingTitle}</p>
                  <p className="text-xs text-stone-500">{b.businessName}</p>
                </td>
                <td className="py-3 pr-4 text-xs">{b.start_date}</td>
                <td className="py-3 pr-4 capitalize text-xs font-semibold">
                  {b.status}
                </td>
                <td className="py-3 pr-4 text-right font-semibold">
                  {formatCurrency(b.total_price, b.currency)}
                </td>
                <td className="py-3 pr-4 text-right text-zambezi-800">
                  {formatCurrency(b.commission_amount, b.currency)} (
                  {b.commission_rate}%)
                </td>
                <td className="py-3 text-right">
                  {formatCurrency(b.provider_payout, b.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
