"use client";

import { Printer } from "lucide-react";

export function PrintVoucherButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold shadow-xs transition-colors"
    >
      <Printer className="w-4 h-4" />
      Print / Save PDF Voucher
    </button>
  );
}
