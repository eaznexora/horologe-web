"use client";

import React, { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Printer, ArrowLeft, Download } from "lucide-react";

export default function InvoicePrintTrigger({ orderNumber }: { orderNumber: string }) {
  const searchParams = useSearchParams();
  const shouldPrint = searchParams.get("print") === "true";

  useEffect(() => {
    if (shouldPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [shouldPrint]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#D4C6B3] px-4 sm:px-8 py-3.5 shadow-sm">
      <div className="max-w-[960px] mx-auto flex items-center justify-between gap-4">
        <a
          href="/account?tab=orders"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#5C4529] hover:text-[#2C241E] transition-colors rounded-none"
        >
          <ArrowLeft size={14} />
          <span>Back to Vault Ledger</span>
        </a>

        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#8C7A6B]">
          <span>Tax Invoice Record</span>
          <span>·</span>
          <span className="font-semibold text-[#2C241E] font-['Times_New_Roman',serif]">
            Ref {orderNumber}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors shadow-xs rounded-none cursor-pointer"
          >
            <Printer size={14} />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
