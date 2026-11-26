import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  Clock,
  Check,
  X,
  Star,
  CalendarClock,
  Info,
} from "lucide-react";
import { getListingBySlug } from "@/lib/data";
import { getCurrentUserAndProfile } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BookingWidget } from "@/components/marketplace/BookingWidget";

interface ListingDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ListingDetailPage({
  params,
}: ListingDetailPageProps) {
  const { slug } = await params;
  const [{ listing, reviews }, { user, profile }] = await Promise.all([
    getListingBySlug(slug),
    getCurrentUserAndProfile(),
  ]);

  if (!listing) {
    notFound();
  }

  const supabaseReady = isSupabaseConfigured();
  const coverImage =
    listing.media?.find((m) => m.is_cover)?.url ||
    listing.media?.[0]?.url ||
    "/images/hero-victoria-falls.jpg";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zambezi-800 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>
        {listing.category && (
          <div className="text-xs text-stone-500 flex items-center gap-2">
            <Link
              href={`/categories/${listing.category.slug}`}
              className="hover:text-zambezi-800 font-medium"
            >
              {listing.category.name}
            </Link>
            {listing.subcategory && (
              <>
                <span>/</span>
                <span>{listing.subcategory.name}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-8">
          {/* Header & Hero Image */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {listing.is_demo && (
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold">
                  Demonstration Listing
                </span>
              )}
              {listing.business?.verification_status === "verified" && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-zambezi-100 text-zambezi-900 text-xs font-semibold">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Verified Local Provider
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 leading-tight mb-3">
              {listing.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-zambezi-700" />
                {listing.location_area}
              </span>
              {listing.duration_label && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-zambezi-700" />
                  {listing.duration_label}
                </span>
              )}
              {listing.business && (
                <span>
                  Hosted by{" "}
                  <strong className="text-stone-900">
                    {listing.business.business_name}
                  </strong>
                </span>
              )}
            </div>
          </div>

          <div className="relative aspect-[16/9] w-full rounded-3xl overflow-hidden border border-mist-200 bg-mist-100 shadow-xs">
            <Image
              src={coverImage}
              alt={listing.title}
              fill
              priority
              className="object-cover"
            />
          </div>

          {/* Overview */}
          <section className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-5">
            <h2 className="text-2xl font-bold text-stone-900">Overview</h2>
            <p className="text-stone-700 leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>

            {listing.highlights.length > 0 && (
              <div className="pt-2">
                <h3 className="text-lg font-bold text-stone-900 mb-3">
                  Experience Highlights
                </h3>
                <ul className="space-y-2">
                  {listing.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-stone-700"
                    >
                      <Check className="w-4 h-4 text-zambezi-700 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Inclusions & Exclusions */}
          {(listing.inclusions.length > 0 || listing.exclusions.length > 0) && (
            <section className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-bold text-stone-900 mb-3">
                  What&apos;s Included
                </h3>
                <ul className="space-y-2">
                  {listing.inclusions.map((inc, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-sm text-stone-700"
                    >
                      <Check className="w-4 h-4 text-zambezi-700 shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-lg font-bold text-stone-900 mb-3">
                  Not Included
                </h3>
                <ul className="space-y-2">
                  {listing.exclusions.map((exc, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-sm text-stone-600"
                    >
                      <X className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* Meeting Point & Cancellation Policy */}
          <section className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2 mb-2">
                <Info className="w-4 h-4 text-zambezi-700" />
                Meeting Point / Check-in
              </h3>
              <p className="text-sm text-stone-600">
                {listing.meeting_point ||
                  "Exact meeting coordinates are shared upon booking confirmation."}
              </p>
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2 mb-2">
                <CalendarClock className="w-4 h-4 text-zambezi-700" />
                Cancellation Policy
              </h3>
              <p className="text-sm text-stone-600">{listing.cancellation_policy}</p>
            </div>
          </section>

          {/* Verified Customer Reviews */}
          <section className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-2xl font-bold text-stone-900">
                Verified Traveller Reviews
              </h2>
              {listing.average_rating && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-900">
                  <Star className="w-4 h-4 fill-sunset-500 text-sunset-500" />
                  {listing.average_rating} ({reviews.length})
                </span>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-stone-600 bg-mist-50 border border-mist-200 rounded-2xl p-5">
                No verified reviews yet. Only travellers with a confirmed or completed booking on this platform can submit a verified review.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-4 rounded-2xl border border-mist-200 bg-mist-50/50"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="font-semibold text-sm text-stone-900">
                        {rev.author_name}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-sunset-700">
                        <Star className="w-3.5 h-3.5 fill-sunset-500 text-sunset-500" />
                        {rev.rating}/5
                      </span>
                    </div>
                    {rev.title && (
                      <p className="text-sm font-semibold text-stone-800 mb-1">
                        {rev.title}
                      </p>
                    )}
                    <p className="text-sm text-stone-600 leading-relaxed">
                      {rev.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Booking Widget Column */}
        <div>
          <BookingWidget
            listing={listing}
            isAuthenticated={Boolean(user)}
            supabaseReady={supabaseReady}
            defaultGuestName={profile?.full_name || ""}
            defaultGuestEmail={profile?.email || user?.email || ""}
            defaultGuestPhone={profile?.phone || ""}
          />
        </div>
      </div>
    </div>
  );
}
