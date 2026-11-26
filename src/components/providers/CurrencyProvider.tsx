"use client";

import { createContext, useContext, useState } from "react";
import { Globe } from "lucide-react";
import type { DisplayCurrency } from "@/types/marketplace";
import {
  CURRENCY_CONFIG,
  SUPPORTED_CURRENCIES,
  formatConvertedCurrency,
} from "@/lib/currency";

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (c: DisplayCurrency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "USD",
  setCurrency: () => {},
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<DisplayCurrency>("USD");

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

export function CurrencySwitcher({ compact = false }: { compact?: boolean }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <label
      className={`inline-flex items-center gap-1.5 rounded-lg border border-mist-200 bg-mist-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 ${
        compact ? "" : "hover:bg-mist-100"
      }`}
      title="Display currency (indicative conversion)"
    >
      <Globe className="w-3.5 h-3.5 text-zambezi-700 shrink-0" />
      <select
        aria-label="Select display currency"
        value={currency}
        onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
        className="bg-transparent focus:outline-none cursor-pointer font-semibold text-stone-800"
      >
        {SUPPORTED_CURRENCIES.map((code) => (
          <option key={code} value={code}>
            {CURRENCY_CONFIG[code].label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PriceDisplay({
  amountUsd,
  className = "",
  showUsdHint = false,
}: {
  amountUsd: number;
  className?: string;
  showUsdHint?: boolean;
}) {
  const { currency } = useCurrency();
  const formatted = formatConvertedCurrency(amountUsd, currency);

  return (
    <span className={className}>
      {formatted}
      {showUsdHint && currency !== "USD" && (
        <span className="text-[11px] font-normal text-stone-500 ml-1">
          (≈ ${amountUsd.toFixed(amountUsd % 1 === 0 ? 0 : 2)} USD)
        </span>
      )}
    </span>
  );
}
