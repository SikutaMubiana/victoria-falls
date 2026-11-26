import type { DisplayCurrency } from "@/types/marketplace";

/**
 * Indicative display conversion rates relative to 1 USD.
 * Bookings remain calculated and stored authoritatively in USD on the server;
 * non-USD figures are clearly labelled as indicative display conversions.
 */
export const CURRENCY_CONFIG: Record<
  DisplayCurrency,
  { code: DisplayCurrency; symbol: string; label: string; rateFromUsd: number }
> = {
  USD: { code: "USD", symbol: "$", label: "USD ($)", rateFromUsd: 1 },
  ZMW: { code: "ZMW", symbol: "K", label: "ZMW (K)", rateFromUsd: 27.5 },
  ZAR: { code: "ZAR", symbol: "R", label: "ZAR (R)", rateFromUsd: 18.2 },
  GBP: { code: "GBP", symbol: "£", label: "GBP (£)", rateFromUsd: 0.79 },
  EUR: { code: "EUR", symbol: "€", label: "EUR (€)", rateFromUsd: 0.92 },
};

export const SUPPORTED_CURRENCIES: DisplayCurrency[] = [
  "USD",
  "ZMW",
  "ZAR",
  "GBP",
  "EUR",
];

export function convertFromUsd(
  amountUsd: number,
  target: DisplayCurrency
): number {
  const rate = CURRENCY_CONFIG[target]?.rateFromUsd ?? 1;
  return Number((amountUsd * rate).toFixed(target === "ZMW" ? 0 : 2));
}

export function formatConvertedCurrency(
  amountUsd: number,
  target: DisplayCurrency
): string {
  const converted = convertFromUsd(amountUsd, target);
  if (target === "ZMW") {
    return `K${Math.round(converted).toLocaleString("en-US")}`;
  }
  if (target === "ZAR") {
    return `R${Math.round(converted).toLocaleString("en-US")}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: target,
    minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(converted);
}
