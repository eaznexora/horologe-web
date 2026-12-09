"use client";

import React from "react";
import { Printer } from "lucide-react";

export default function PrintDossierButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] text-xs uppercase tracking-[0.18em] font-semibold rounded-none transition-colors cursor-pointer shadow-xs"
    >
      <Printer size={14} />
      <span>Print / Save Dossier PDF</span>
    </button>
  );
}
