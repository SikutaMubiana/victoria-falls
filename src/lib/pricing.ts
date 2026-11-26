import type { PricingUnit, SeasonalPrice } from "@/types/marketplace";

export interface PriceBreakdown {
  unitPrice: number;
  effectiveUnitPrice: number;
  quantity: number;
  nights: number;
  multiplier: number;
  grossAmount: number;
  discountAmount: number;
  appliedSeasonLabel: string | null;
  subtotal: number;
  commissionRate: number;
  commissionAmount: number;
  providerPayout: number;
  totalPrice: number;
}

export function calculateNights(startDate: string, endDate?: string | null): number {
  if (!endDate) return 1;
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

export function calculateBookingPrice(params: {
  basePrice: number;
  pricingUnit: PricingUnit;
  startDate: string;
  endDate?: string | null;
  quantity: number;
  seasonalPrices?: SeasonalPrice[];
  customDatePrice?: number | null;
  commissionRate?: number;
}): PriceBreakdown {
  const {
    basePrice,
    pricingUnit,
    startDate,
    endDate,
    quantity,
    seasonalPrices = [],
    customDatePrice = null,
    commissionRate = 10,
  } = params;

  const nights =
    pricingUnit === "per_night" ? calculateNights(startDate, endDate) : 1;

  const unitPrice = customDatePrice !== null ? customDatePrice : basePrice;

  // Find active seasonal rule covering startDate
  const matchingSeason = seasonalPrices.find(
    (rule) =>
      rule.is_active &&
      startDate >= rule.start_date &&
      startDate <= rule.end_date
  );

  let effectiveUnitPrice = unitPrice;
  let appliedSeasonLabel: string | null = null;

  if (matchingSeason) {
    appliedSeasonLabel = matchingSeason.label;
    if (matchingSeason.override_price !== null) {
      effectiveUnitPrice = Number(matchingSeason.override_price);
    } else if (matchingSeason.discount_percent !== null) {
      effectiveUnitPrice = Number(
        (unitPrice * (1 - Number(matchingSeason.discount_percent) / 100)).toFixed(2)
      );
    }
  }

  let multiplier = quantity;
  if (pricingUnit === "per_night") {
    multiplier = quantity * nights;
  } else if (pricingUnit === "per_group" || pricingUnit === "flat") {
    multiplier = 1;
  }

  const grossAmount = Number((unitPrice * multiplier).toFixed(2));
  const subtotal = Number((effectiveUnitPrice * multiplier).toFixed(2));
  const discountAmount = Math.max(0, Number((grossAmount - subtotal).toFixed(2)));
  const commissionAmount = Number(((subtotal * commissionRate) / 100).toFixed(2));
  const providerPayout = Number((subtotal - commissionAmount).toFixed(2));

  return {
    unitPrice,
    effectiveUnitPrice,
    quantity,
    nights,
    multiplier,
    grossAmount,
    discountAmount,
    appliedSeasonLabel,
    subtotal,
    commissionRate,
    commissionAmount,
    providerPayout,
    totalPrice: subtotal,
  };
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPricingUnit(unit: PricingUnit): string {
  switch (unit) {
    case "per_person":
      return "per person";
    case "per_night":
      return "per night";
    case "per_group":
      return "per group";
    case "flat":
      return "flat rate";
  }
}
