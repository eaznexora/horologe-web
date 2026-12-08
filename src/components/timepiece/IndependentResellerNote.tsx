import React from "react";

/**
 * Editorial independent-reseller disclaimer displayed below the Key Specifications grid.
 */
export default function IndependentResellerNote() {
  return (
    <div className="mt-6 bg-[#EFE8DD]/85 border border-[#2C241E]/12 border-l-2 border-l-[#5C4529] px-5 py-3.5 sm:px-6 sm:py-4 flex items-center justify-center sm:justify-start gap-3">
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rounded-full bg-[#5C4529] shrink-0 hidden sm:inline-block"
      />
      <p className="text-xs sm:text-[13.5px] leading-relaxed font-serif italic text-[#2C241E] tracking-wide text-center sm:text-left">
        Horologe Royale by Watch Care is an independent reseller and we are not affiliated with any brands.
      </p>
    </div>
  );
}
