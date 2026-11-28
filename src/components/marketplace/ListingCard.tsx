import Link from "next/link";
import Image from "next/image";
import { MapPin, Clock, BadgeCheck, Star, Tag } from "lucide-react";
import type { Listing } from "@/types/marketplace";
import { formatPricingUnit } from "@/lib/pricing";
import { PriceDisplay } from "@/components/providers/CurrencyProvider";

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const coverImage =
    listing.media?.find((m) => m.is_cover)?.url ||
    listing.media?.[0]?.url ||
    "/images/hero-victoria-falls.jpg";

  const activeSeason = listing.seasonal_prices?.find((s) => s.is_active);

  return (
    <Link
      href={`/listings/${listing.slug}`}
      className="group bg-white rounded-2xl border border-mist-200 overflow-hidden shadow-xs hover:shadow-md hover:border-zambezi-600/40 transition-all flex flex-col"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-mist-100">
        <Image
          src={coverImage}
          alt={listing.media?.[0]?.alt_text || listing.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.category?.name && (
            <span className="px-2.5 py-1 rounded-full bg-zambezi-950/80 backdrop-blur-xs text-white text-xs font-medium">
              {listing.category.name}
            </span>
          )}
          {listing.is_demo && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100/95 text-amber-950 border border-amber-300 text-[11px] font-semibold">
              Demo Listing
            </span>
          )}
        </div>

        {activeSeason?.discount_percent && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sunset-600 text-white text-xs font-semibold shadow-sm">
            <Tag className="w-3 h-3" />
            {activeSeason.discount_percent}% Seasonal Offer
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-stone-500 mb-2">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-zambezi-700 shrink-0" />
            <span className="truncate">{listing.location_area}</span>
          </span>
          {listing.average_rating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-stone-800 shrink-0">
              <Star className="w-3.5 h-3.5 fill-sunset-500 text-sunset-500" />
              {listing.average_rating} ({listing.review_count})
            </span>
          ) : (
            <span className="text-[11px] text-stone-400 shrink-0">New listing</span>
          )}
        </div>

        <h3 className="font-serif text-lg font-bold text-stone-900 group-hover:text-zambezi-800 transition-colors line-clamp-2 mb-2">
          {listing.title}
        </h3>

        <p className="text-sm text-stone-600 line-clamp-2 mb-4 flex-1">
          {listing.summary}
        </p>

        <div className="pt-3.5 border-t border-mist-200 flex items-end justify-between gap-3">
          <div>
            {listing.business && (
              <p className="text-xs text-stone-500 flex items-center gap-1 mb-0.5">
                {listing.business.verification_status === "verified" && (
                  <BadgeCheck className="w-3.5 h-3.5 text-zambezi-700 shrink-0" />
                )}
                <span className="truncate max-w-[160px]">
                  {listing.business.business_name}
                </span>
              </p>
            )}
            {listing.duration_label && (
              <p className="text-[11px] text-stone-400 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {listing.duration_label}
              </p>
            )}
          </div>

          <div className="text-right shrink-0">
            <p className="text-lg font-bold text-zambezi-950 leading-none">
              <PriceDisplay amountUsd={Number(listing.base_price)} />
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {formatPricingUnit(listing.pricing_unit)}
            </p>
            {listing.resident_price !== null &&
              listing.resident_price !== undefined &&
              Number.isFinite(Number(listing.resident_price)) && (
                <p className="text-[10px] font-semibold text-zambezi-700 mt-0.5">
                  Resident:{" "}
                  <PriceDisplay amountUsd={Number(listing.resident_price)} />
                </p>
              )}
          </div>
        </div>
      </div>
    </Link>
  );
}
