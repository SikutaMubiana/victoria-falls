"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Calendar, Users, ShieldCheck, CheckCircle2, Heart } from "lucide-react";
import type { Listing } from "@/types/marketplace";
import {
  calculateBookingPrice,
  formatCurrency,
  formatPricingUnit,
} from "@/lib/pricing";
import {
  createBookingAction,
  toggleWishlistAction,
} from "@/app/actions/marketplace";

interface BookingWidgetProps {
  listing: Listing;
  isAuthenticated: boolean;
  supabaseReady: boolean;
  defaultGuestName?: string;
  defaultGuestEmail?: string;
  defaultGuestPhone?: string;
}

export function BookingWidget({
  listing,
  isAuthenticated,
  supabaseReady,
  defaultGuestName = "",
  defaultGuestEmail = "",
  defaultGuestPhone = "",
}: BookingWidgetProps) {
  const today = new Date().toISOString().split("T")[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(
    listing.pricing_unit === "per_night" ? tomorrow : ""
  );
  const [quantity, setQuantity] = useState(listing.min_guests || 1);
  const [guestName, setGuestName] = useState(defaultGuestName);
  const [guestEmail, setGuestEmail] = useState(defaultGuestEmail);
  const [guestPhone, setGuestPhone] = useState(defaultGuestPhone);
  const [specialRequests, setSpecialRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const pricing = useMemo(
    () =>
      calculateBookingPrice({
        basePrice: Number(listing.base_price),
        pricingUnit: listing.pricing_unit,
        startDate: startDate || today,
        endDate: listing.pricing_unit === "per_night" ? endDate || tomorrow : null,
        quantity,
        seasonalPrices: listing.seasonal_prices ?? [],
      }),
    [listing, startDate, endDate, quantity, today, tomorrow]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await createBookingAction({
        listingId: listing.id,
        startDate,
        endDate: listing.pricing_unit === "per_night" ? endDate : undefined,
        quantity,
        guestName,
        guestEmail,
        guestPhone,
        specialRequests,
      });

      setFeedback({
        type: res.ok ? "success" : "error",
        text: res.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWishlist() {
    setWishlistBusy(true);
    setFeedback(null);
    try {
      const res = await toggleWishlistAction(listing.id);
      setFeedback({ type: res.ok ? "success" : "error", text: res.message });
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-mist-200 shadow-sm p-6 sticky top-24">
      <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-mist-200">
        <div>
          <span className="text-2xl font-bold text-zambezi-950">
            {formatCurrency(pricing.effectiveUnitPrice, listing.currency)}
          </span>
          <span className="text-sm text-stone-500 ml-1.5">
            {formatPricingUnit(listing.pricing_unit)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleWishlist}
          disabled={wishlistBusy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-mist-200 text-xs font-medium text-stone-700 hover:bg-mist-100 transition-colors"
        >
          <Heart className="w-3.5 h-3.5 text-sunset-600" />
          Save
        </button>
      </div>

      {listing.is_demo && (
        <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Demo Preview Listing:</strong> Rates and details are for
          marketplace demonstration. Connect Supabase and publish real provider
          listings to process live bookings.
        </div>
      )}

      {feedback && (
        <div
          className={`mt-4 p-3.5 rounded-xl text-sm border flex items-start gap-2 ${
            feedback.type === "success"
              ? "bg-zambezi-50 border-zambezi-600/30 text-zambezi-950"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" && (
            <CheckCircle2 className="w-4 h-4 text-zambezi-700 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className={listing.pricing_unit === "per_night" ? "grid grid-cols-2 gap-3" : ""}>
          <div>
            <label htmlFor="startDate" className="block text-xs font-semibold text-stone-700 mb-1">
              <Calendar className="w-3.5 h-3.5 inline mr-1 text-zambezi-700" />
              {listing.pricing_unit === "per_night" ? "Check-in" : "Visit Date"}
            </label>
            <input
              id="startDate"
              type="date"
              min={today}
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
            />
          </div>

          {listing.pricing_unit === "per_night" && (
            <div>
              <label htmlFor="endDate" className="block text-xs font-semibold text-stone-700 mb-1">
                Check-out
              </label>
              <input
                id="endDate"
                type="date"
                min={startDate || today}
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
              />
            </div>
          )}
        </div>

        <div>
          <label htmlFor="quantity" className="block text-xs font-semibold text-stone-700 mb-1">
            <Users className="w-3.5 h-3.5 inline mr-1 text-zambezi-700" />
            {listing.pricing_unit === "per_night"
              ? "Rooms / Units"
              : listing.pricing_unit === "per_group"
                ? "Vehicles / Groups"
                : "Guests"}
          </label>
          <input
            id="quantity"
            type="number"
            min={listing.min_guests}
            max={listing.max_guests}
            required
            value={quantity}
            onChange={(e) =>
              setQuantity(Math.max(listing.min_guests, Number(e.target.value) || 1))
            }
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
          <p className="text-[11px] text-stone-500 mt-1">
            Capacity: {listing.min_guests}–{listing.max_guests}
          </p>
        </div>

        {/* Live Price Breakdown */}
        <div className="p-3.5 rounded-xl bg-mist-50 border border-mist-200 space-y-1.5 text-sm">
          <div className="flex justify-between text-stone-600">
            <span>
              {formatCurrency(pricing.unitPrice, listing.currency)} ×{" "}
              {listing.pricing_unit === "per_night"
                ? `${quantity} unit(s) × ${pricing.nights} night(s)`
                : listing.pricing_unit === "per_group" || listing.pricing_unit === "flat"
                  ? "1 booking"
                  : `${quantity} guest(s)`}
            </span>
            <span>{formatCurrency(pricing.grossAmount, listing.currency)}</span>
          </div>
          {pricing.discountAmount > 0 && (
            <div className="flex justify-between text-zambezi-700 font-medium">
              <span>{pricing.appliedSeasonLabel || "Seasonal discount"}</span>
              <span>-{formatCurrency(pricing.discountAmount, listing.currency)}</span>
            </div>
          )}
          <div className="pt-2 border-t border-mist-200 flex justify-between font-bold text-stone-900">
            <span>Estimated Total</span>
            <span>{formatCurrency(pricing.totalPrice, listing.currency)}</span>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <input
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Full Name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
          <input
            type="email"
            required
            value={guestEmail}
            onChange={(e) => setGuestEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
          <input
            type="tel"
            required
            value={guestPhone}
            onChange={(e) => setGuestPhone(e.target.value)}
            placeholder="Phone / WhatsApp (+260...)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
          <textarea
            rows={2}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Special requests (pickup lodge, dietary needs, accessibility)"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
        </div>

        {!supabaseReady ? (
          <Link
            href="/login"
            className="block w-full text-center py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold transition-colors"
          >
            Connect Supabase to Book
          </Link>
        ) : !isAuthenticated ? (
          <Link
            href={`/login?next=/listings/${listing.slug}`}
            className="block w-full text-center py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold transition-colors"
          >
            Log In to Request Booking
          </Link>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {submitting ? "Submitting Request..." : "Request Booking"}
          </button>
        )}

        <p className="text-[11px] text-stone-500 flex items-start gap-1.5 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-zambezi-700 shrink-0 mt-0.5" />
          <span>
            No card is charged upfront. Your booking request is confirmed directly by the provider with server-verified pricing.
          </span>
        </p>
      </form>
    </div>
  );
}
