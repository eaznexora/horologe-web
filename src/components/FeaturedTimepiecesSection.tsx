import React from "react";
import Link from "next/link";
import { getHomepageFeaturedTimepieces, Product } from "@/lib/catalog";
import { formatINR } from "@/lib/currency";
import SafeImage from "@/components/SafeImage";
import type { HighlightBadgeConfig } from "@/lib/highlightBadge";

export interface FeaturedWatchCard {
  id: string;
  name: string;
  brand: string;
  tagline?: string;
  description?: string;
  image: string;
  price?: number | string;
  rawPrice?: number;
  status?: string;
  isSold?: boolean;
  sold?: boolean;
  slug?: string;
  href: string;
  highlightBadge?: HighlightBadgeConfig;
}

interface FeaturedTimepiecesSectionProps {
  timepieces?: Product[] | FeaturedWatchCard[];
}

export default async function FeaturedTimepiecesSection({
  timepieces,
}: FeaturedTimepiecesSectionProps = {}) {
  const watches = (timepieces && timepieces.length > 0)
    ? timepieces
    : await getHomepageFeaturedTimepieces(8);

  if (!watches || watches.length === 0) {
    return null;
  }

  return (
    <section className="relative w-full bg-[#E7DDD2] py-16 md:py-24 border-t border-[#D4C6B3]/40 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16">
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto mb-12 md:mb-16 lg:mb-20">
          <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-serif font-normal leading-[0.95] tracking-tight uppercase">
            <span className="text-[#2C241E] block">OUR FEATURED</span>
            <span className="text-[#5C4529] block mt-1.5 sm:mt-2">TIMEPIECES.</span>
          </h2>
          <p className="text-[#6D5D50] font-sans text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl mx-auto mt-5 sm:mt-6">
            An exceptional assembly of master horology, authenticated provenance, and immediate insured armored dispatch.
          </p>
        </div>

        {/* Responsive Grid matching /collections */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 lg:gap-8">
          {watches.map((watch) => {
            const isSold =
              String(watch.status || "").trim().toLowerCase() === "sold" ||
              Boolean((watch as FeaturedWatchCard).isSold) ||
              Boolean((watch as FeaturedWatchCard).sold);

            const rawNum =
              typeof watch.rawPrice === "number"
                ? watch.rawPrice
                : typeof watch.price === "number"
                ? watch.price
                : 0;

            const watchPriceDisplay =
              typeof watch.price === "string" && watch.price.trim().length > 0 && !watch.price.includes("₹0")
                ? watch.price
                : rawNum > 0
                ? formatINR(rawNum, false)
                : isSold
                ? "Acquired — Archive Valuation"
                : "Price Upon Request";

            const watchHref =
              watch.href || (watch.slug ? `/timepiece/${watch.slug}` : "/timepiece");

            const watchTagline =
              watch.tagline || watch.description || "Certified Haute Horlogerie";

            return (
              <Link
                key={watch.id}
                href={watchHref}
                className="group flex flex-col bg-[#E7DDD2] h-full cursor-pointer rounded-none"
              >
                {/* Watch Image & Desktop Hover Overlay */}
                <div className="relative w-full aspect-[4/5] overflow-hidden bg-[#D8CCC0]/40 shadow-sm group-hover:shadow-md transition-shadow duration-500 rounded-none">
                  <SafeImage
                    src={watch.image || "/logo.png"}
                    fallbackSrc="/logo.png"
                    alt={watch.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out rounded-none"
                  />

                  {/* Top-Left Corner Badges (Custom Highlight + Acquired Stack) */}
                  {((watch.highlightBadge?.enabled && watch.highlightBadge.text) || isSold) && (
                    <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5 pointer-events-none">
                      {watch.highlightBadge?.enabled && watch.highlightBadge.text && (
                        <span
                          style={{
                            backgroundColor: watch.highlightBadge.bgColor || "#765733",
                            color: watch.highlightBadge.textColor || "#FFFFFF",
                          }}
                          className="text-[10px] tracking-[0.2em] uppercase font-medium px-2.5 py-1 border border-black/15 shadow-xs rounded-none"
                        >
                          {watch.highlightBadge.text}
                        </span>
                      )}
                      {isSold && (
                        <span className="bg-[#2C241E]/95 text-[#EFE8DD] text-[10px] tracking-[0.2em] uppercase font-medium px-2.5 py-1 border border-[#5C4529]/50 shadow-xs rounded-none">
                          ACQUIRED
                        </span>
                      )}
                    </div>
                  )}

                  {/* Desktop Dark Gradient Hover Overlay — Visible only on md+ on hover */}
                  <div className="hidden md:flex absolute inset-0 flex-col justify-end p-5 lg:p-6 z-10 pointer-events-none bg-gradient-to-t from-black/95 via-black/70 to-transparent opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-500 ease-out rounded-none">
                    {watch.brand && (
                      <span className="text-[10px] tracking-[0.2em] uppercase font-mono text-[#EFE8DD]/80 mb-1">
                        {watch.brand}
                      </span>
                    )}
                    <h3 className="font-serif text-white text-[18px] lg:text-[21px] leading-[1.15] mb-1.5 font-normal line-clamp-2">
                      {watch.name}
                    </h3>
                    <p className="font-sans text-[#D5CEC5] text-[11px] lg:text-[12px] leading-snug mb-3 line-clamp-2">
                      {watchTagline}
                    </p>
                    <div className="font-serif text-[#EFE8DD] text-base lg:text-lg font-medium mb-3 font-['Times_New_Roman',serif]">
                      {watchPriceDisplay}
                    </div>
                    <div className="w-full border border-white/80 hover:border-white bg-black/40 hover:bg-white hover:text-black text-white text-[11px] lg:text-[12px] tracking-[0.16em] uppercase font-medium py-2.5 px-4 flex items-center justify-center gap-2 transition-colors duration-300 rounded-none">
                      <span>VIEW TIMEPIECE &rarr;</span>
                    </div>
                  </div>
                </div>

                {/* Mobile Details Container — Visible only on mobile (< md) */}
                <div className="flex flex-col md:!hidden pt-3 pb-2 px-1 justify-between flex-grow bg-[#E7DDD2] rounded-none">
                  <div>
                    {watch.brand && (
                      <span className="text-[9px] tracking-[0.18em] uppercase font-mono text-[#8C7A6B] block mb-0.5">
                        {watch.brand}
                      </span>
                    )}
                    <h3 className="font-serif text-[14px] sm:text-[16px] text-[#6D5438] leading-[1.18] mb-1 line-clamp-2">
                      {watch.name}
                    </h3>
                    <p className="font-sans text-[11px] text-[#827466] leading-snug mb-2 line-clamp-2">
                      {watchTagline}
                    </p>
                  </div>

                  <div>
                    <span className="font-serif text-[13px] sm:text-[14px] font-semibold text-[#2C241E] mb-2 block font-['Times_New_Roman',serif]">
                      {watchPriceDisplay}
                    </span>
                    <div className="w-full border border-[#9D856D] bg-[#E7DDD2] text-[#6D5438] text-[10px] sm:text-[11px] tracking-[0.14em] uppercase font-medium py-2 px-2 flex items-center justify-center gap-1.5 active:bg-[#6D5438] active:text-white transition-colors rounded-none">
                      <span>VIEW TIMEPIECE &rarr;</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Bottom CTA to View All Collections */}
        <div className="mt-12 md:mt-16 text-center">
          <Link
            href="/collections"
            className="inline-flex items-center gap-2.5 border border-[#5C4529] bg-transparent text-[#5C4529] hover:bg-[#5C4529] hover:text-[#EFE8DD] px-8 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300 rounded-none cursor-pointer shadow-xs"
          >
            <span>EXPLORE ALL TIMEPIECES</span>
            <span className="text-sm leading-none">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
