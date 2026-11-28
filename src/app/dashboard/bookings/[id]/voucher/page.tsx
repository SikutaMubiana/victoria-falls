import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Compass,
  Calendar,
  MapPin,
  Phone,
  Users,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  createServerSupabaseClient,
  getCurrentUserAndProfile,
} from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_BOOKINGS } from "@/lib/demo-dashboards";
import { formatCurrency } from "@/lib/pricing";
import { PrintVoucherButton } from "@/components/marketplace/PrintVoucherButton";

interface VoucherPageProps {
  params: Promise<{ id: string }>;
}

export default async function BookingVoucherPage({ params }: VoucherPageProps) {
  const { id } = await params;
  const supabaseReady = isSupabaseConfigured();

  let booking: {
    id: string;
    booking_reference: string;
    start_date: string;
    end_date: string | null;
    quantity: number;
    nights: number;
    rate_tier?: string;
    total_price: number;
    currency: string;
    status: string;
    payment_status: string;
    guest_name: string;
    guest_email: string;
    guest_phone: string;
    special_requests: string | null;
    provider_response_note: string | null;
    listingTitle: string;
    locationArea: string;
    meetingPoint: string | null;
    businessName: string;
    businessPhone: string;
    businessEmail?: string;
  } | null = null;

  if (!supabaseReady) {
    const demo = DEMO_BOOKINGS.find((b) => b.id === id);
    if (demo) {
      booking = {
        id: demo.id,
        booking_reference: demo.booking_reference,
        start_date: demo.start_date,
        end_date: demo.end_date,
        quantity: demo.quantity,
        nights: demo.nights,
        rate_tier: "international",
        total_price: demo.total_price,
        currency: demo.currency,
        status: demo.status,
        payment_status: demo.payment_status,
        guest_name: demo.guest_name,
        guest_email: demo.guest_email,
        guest_phone: demo.guest_phone,
        special_requests: demo.special_requests,
        provider_response_note: demo.provider_response_note,
        listingTitle: demo.listing.title,
        locationArea: demo.listing.location_area,
        meetingPoint: "Victoria Falls Park Main Entrance Gate (Demo)",
        businessName: demo.business.business_name,
        businessPhone: demo.business.contact_phone,
      };
    }
  } else {
    const { user } = await getCurrentUserAndProfile();
    if (!user) notFound();

    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("bookings")
      .select(
        `
        *,
        listing:listings(title, location_area, meeting_point),
        business:businesses(business_name, contact_phone, contact_email)
      `
      )
      .eq("id", id)
      .single();

    if (data) {
      const listing = data.listing as {
        title?: string;
        location_area?: string;
        meeting_point?: string | null;
      } | null;
      const business = data.business as {
        business_name?: string;
        contact_phone?: string;
        contact_email?: string;
      } | null;

      booking = {
        id: data.id,
        booking_reference: data.booking_reference,
        start_date: data.start_date,
        end_date: data.end_date,
        quantity: data.quantity,
        nights: data.nights,
        rate_tier: data.rate_tier || "international",
        total_price: Number(data.total_price),
        currency: data.currency,
        status: data.status,
        payment_status: data.payment_status,
        guest_name: data.guest_name,
        guest_email: data.guest_email,
        guest_phone: data.guest_phone,
        special_requests: data.special_requests,
        provider_response_note: data.provider_response_note,
        listingTitle: listing?.title || "Victoria Falls Experience",
        locationArea: listing?.location_area || "Livingstone, Zambia",
        meetingPoint: listing?.meeting_point ?? null,
        businessName: business?.business_name || "Local Provider",
        businessPhone: business?.contact_phone || "",
        businessEmail: business?.contact_email || "",
      };
    }
  }

  if (!booking) {
    notFound();
  }

  const qrPayload = JSON.stringify({
    platform: "Victoria Falls Marketplace",
    ref: booking.booking_reference,
    service: booking.listingTitle,
    date: booking.start_date,
    guest: booking.guest_name,
    qty: booking.quantity,
    tier: booking.rate_tier || "international",
    status: booking.status,
  });

  const qrSvg = await QRCode.toString(qrPayload, {
    type: "svg",
    width: 220,
    margin: 2,
    color: {
      dark: "#062920",
      light: "#ffffff",
    },
  });
  const qrDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`;

  return (
    <div className="space-y-6">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zambezi-800 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Bookings
        </Link>
        <PrintVoucherButton />
      </div>

      {/* Printable Boarding-Pass Style Digital Voucher */}
      <div className="bg-white rounded-3xl border border-mist-200 shadow-md overflow-hidden print:shadow-none print:border-stone-300">
        {/* Top Banner */}
        <div className="bg-zambezi-950 text-white px-6 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-zambezi-700 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-sunset-500 font-semibold">
                Victoria Falls &amp; Livingstone Official Booking Pass
              </p>
              <h1 className="font-serif text-xl sm:text-2xl font-bold">
                {booking.listingTitle}
              </h1>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-stone-300">
              Booking Reference
            </p>
            <p className="font-mono text-lg font-bold tracking-wide text-amber-300">
              {booking.booking_reference}
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div className="md:col-span-2 space-y-5">
            <div className="flex flex-wrap gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                  booking.status === "confirmed" || booking.status === "completed"
                    ? "bg-zambezi-100 text-zambezi-900"
                    : "bg-amber-100 text-amber-950"
                }`}
              >
                {booking.status === "confirmed" || booking.status === "completed" ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                Status: {booking.status}
              </span>

              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-mist-100 text-stone-800 capitalize">
                {booking.rate_tier === "resident"
                  ? "Zambian Resident / SADC Rate"
                  : "International Rate"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3.5 rounded-2xl bg-mist-50 border border-mist-200">
                <p className="text-xs text-stone-500 flex items-center gap-1 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-zambezi-700" />
                  Scheduled Date
                </p>
                <p className="font-bold text-stone-900">
                  {booking.start_date}
                  {booking.end_date ? ` → ${booking.end_date}` : ""}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-mist-50 border border-mist-200">
                <p className="text-xs text-stone-500 flex items-center gap-1 mb-1">
                  <Users className="w-3.5 h-3.5 text-zambezi-700" />
                  Traveller &amp; Party Size
                </p>
                <p className="font-bold text-stone-900">{booking.guest_name}</p>
                <p className="text-xs text-stone-600">
                  Qty: {booking.quantity} · {booking.guest_phone}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-mist-50 border border-mist-200">
                <p className="text-xs text-stone-500 flex items-center gap-1 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-zambezi-700" />
                  Location &amp; Meeting Point
                </p>
                <p className="font-semibold text-stone-900">
                  {booking.locationArea}
                </p>
                {booking.meetingPoint && (
                  <p className="text-xs text-stone-600 mt-0.5">
                    {booking.meetingPoint}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-mist-50 border border-mist-200">
                <p className="text-xs text-stone-500 flex items-center gap-1 mb-1">
                  <Phone className="w-3.5 h-3.5 text-zambezi-700" />
                  Local Service Provider
                </p>
                <p className="font-bold text-stone-900">{booking.businessName}</p>
                {booking.businessPhone && (
                  <p className="text-xs text-stone-600 mt-0.5">
                    {booking.businessPhone}
                  </p>
                )}
              </div>
            </div>

            {booking.provider_response_note && (
              <div className="p-3.5 rounded-xl bg-zambezi-50 border border-zambezi-600/20 text-xs text-zambezi-950">
                <strong>Provider Instructions:</strong>{" "}
                {booking.provider_response_note}
              </div>
            )}

            {booking.special_requests && (
              <div className="p-3.5 rounded-xl bg-mist-50 border border-mist-200 text-xs text-stone-700">
                <strong>Guest Notes:</strong> {booking.special_requests}
              </div>
            )}
          </div>

          {/* Scannable QR Code Column */}
          <div className="flex flex-col items-center justify-center text-center p-5 rounded-2xl bg-mist-50 border border-dashed border-stone-300">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR Code for booking ${booking.booking_reference}`}
              width={190}
              height={190}
              className="rounded-xl bg-white p-2 border border-mist-200 shadow-xs"
            />
            <p className="text-xs font-semibold text-stone-800 mt-3">
              Present QR Pass on Arrival
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Scannable offline by guides, jetties &amp; lodges
            </p>
            <div className="mt-4 pt-3 border-t border-mist-200 w-full">
              <p className="text-[11px] text-stone-500 uppercase tracking-wider">
                Total Booking Value
              </p>
              <p className="text-xl font-bold text-zambezi-950">
                {formatCurrency(booking.total_price, booking.currency)}
              </p>
              <p className="text-[11px] text-stone-500 capitalize">
                Payment: {booking.payment_status.replace("_", " ")}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-4 bg-mist-50 border-t border-mist-200 flex flex-wrap justify-between gap-2 text-[11px] text-stone-500">
          <span>Victoria Falls Marketplace · Livingstone, Zambia</span>
          <span>Support: support@victoriafalls.com · +260 97 123 4567</span>
        </div>
      </div>
    </div>
  );
}
