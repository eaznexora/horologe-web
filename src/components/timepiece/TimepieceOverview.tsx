"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Share2, Info, Check, Sparkles } from "lucide-react";
import TimepieceEnquiryModal from "./TimepieceEnquiryModal";
import BespokeSourcingModal from "./BespokeSourcingModal";
import WatchGallery from "./WatchGallery";

const galleryImages = [
  {
    id: 1,
    src: "/assets/product-details-main.png",
    alt: "Rolex Cosmograph Daytona - Wrist Showcase View",
  },
  {
    id: 2,
    src: "/assets/categories-brandnew.png",
    alt: "Rolex Cosmograph Daytona - Showcase Angle",
  },
  {
    id: 3,
    src: "/assets/categories-preowned.png",
    alt: "Rolex Cosmograph Daytona - Side Profile",
  },
  {
    id: 4,
    src: "/assets/Rolex Daytona.png",
    alt: "Rolex Cosmograph Daytona - Dial Detail",
  },
];

export default function TimepieceOverview({
  enableBespokeSourcing = false,
}: {
  enableBespokeSourcing?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [showPriceInfo, setShowPriceInfo] = useState(false);
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [isBespokeModalOpen, setIsBespokeModalOpen] = useState(false);

  const images = galleryImages.map((g) => g.src).slice(0, 6);

  const handleShare = async () => {
    if (typeof window !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Rolex Cosmograph Daytona | Horologe Royale",
          text: "Explore this exceptional Rolex Cosmograph Daytona at Horologe Royale.",
          url: window.location.href,
        });
        return;
      } catch {
        // User dismissed share sheet
      }
    }

    if (typeof window !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        // Fallback silently
      }
    }
  };

  return (
    <section className="w-full bg-[#E7DDD2] text-[#2C241E] pt-6 sm:pt-10 lg:pt-14 pb-2 md:pb-3 lg:pb-4 font-sans select-none">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-start">

          {/* ========================================================= */}
          {/* 1. LEFT MEDIA GALLERY (TIGHT PORTRAIT & COMPACT THUMBNAILS)*/}
          {/* ========================================================= */}
          <div className="w-full md:col-span-6 lg:col-span-5 mb-6 md:mb-0">
            <WatchGallery
              images={images}
              watchName="ROLEX COSMOGRAPH DAYTONA"
              status="active"
              tagline="The Definitive Benchmark in High-Performance Motor Racing Chronographs."
              onShare={handleShare}
              copied={copied}
            />
          </div>

          {/* ========================================================= */}
          {/* 2. RIGHT DETAILS SECTION                                  */}
          {/* ========================================================= */}
          <div className="w-full md:col-span-6 lg:col-span-7 flex flex-col justify-between py-0.5 relative">

            {/* Top Details Block */}
            <div>
              {/* Desktop Share Icon at top-right corner of this column */}
              <div className="hidden md:block absolute top-0.5 right-0 z-10">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share timepiece"
                  className="text-[#4A3E31] hover:text-black transition-colors p-1 cursor-pointer flex items-center gap-1.5 text-xs"
                >
                  {copied ? (
                    <span className="flex items-center gap-1 text-[#6D5333] font-medium text-sm">
                      <Check size={22} /> Copied!
                    </span>
                  ) : (
                    <Share2 size={26} className="w-6.5 h-6.5 lg:w-7 lg:h-7" strokeWidth={1.7} />
                  )}
                </button>
              </div>

              {/* Title ("ROLEX COSMOGRAPH DAYTONA") — Exactly 2 lines */}
              <h1 className="font-serif uppercase text-[28px] sm:text-[34px] md:text-[38px] lg:text-[44px] xl:text-[48px] leading-[1.04] text-[#5C4831] tracking-tight font-normal mb-1 sm:mb-1.5 pr-8 md:pr-10">
                <span className="block whitespace-nowrap">ROLEX COSMOGRAPH</span>
                <span className="block whitespace-nowrap">DAYTONA</span>
              </h1>

              {/* Sub-Spec */}
              <p className="text-[13px] md:text-[16px] lg:text-[18px] text-[#7A6E63] font-sans mb-2.5 sm:mb-3 tracking-normal">
                Chronograph &nbsp;|&nbsp; Automatic
              </p>

              {/* Status Badges — Increased container heights & text size */}
              <div className="flex flex-wrap items-center gap-2 md:gap-2.5 mb-2.5 sm:mb-3">
                <span className="bg-[#6D5333] text-white text-[14px] md:text-[15px] lg:text-[16px] px-4 md:px-5 h-[38px] md:h-[42px] font-medium leading-none inline-flex items-center justify-center">
                  Preowned
                </span>
                <span className="bg-[#D4C5B3] text-[#332A20] text-[14px] md:text-[15px] lg:text-[16px] px-4 md:px-5 h-[38px] md:h-[42px] font-medium leading-none inline-flex items-center justify-center">
                  Excellent Condition
                </span>
                <span className="bg-[#D4C5B3] text-[#332A20] text-[14px] md:text-[15px] lg:text-[16px] px-4 md:px-5 h-[38px] md:h-[42px] font-medium leading-none inline-flex items-center justify-center">
                  Full Set
                </span>
              </div>

              {/* Description */}
              <p className="text-[13px] md:text-[16px] lg:text-[17px] text-[#4A423A] leading-relaxed mb-3 sm:mb-3.5 font-sans">
                Precision engineered for those who value every second.
              </p>

              {/* Pricing Section */}
              <div className="relative mb-2 sm:mb-2.5">
                {/* Desktop Pricing Row (hidden md:flex) — Single-line Times New Roman */}
                <div
                  className="hidden md:flex items-center flex-nowrap whitespace-nowrap gap-3 sm:gap-4 overflow-visible select-none"
                  style={{ fontFamily: "'Times New Roman', Times, serif" }}
                >
                  {/* Current Price + Solid Filled Info Trigger */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[32px] sm:text-[38px] lg:text-[44px] text-[#6D5333] leading-none tracking-tight font-normal">
                      ₹20,00,000.00
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPriceInfo(!showPriceInfo)}
                      onMouseEnter={() => setShowPriceInfo(true)}
                      onMouseLeave={() => setShowPriceInfo(false)}
                      aria-label="Price Details"
                      className="cursor-pointer flex items-center justify-center transition-transform hover:scale-105"
                    >
                      <svg
                        className="w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] fill-[#6D5333]"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Strikethrough Original Price */}
                  <span className="text-[23px] sm:text-[26px] lg:text-[29px] text-[#9E8E7D] line-through font-normal shrink-0">
                    ₹25,00,000.00
                  </span>

                  {/* Savings Badge */}
                  <span className="bg-[#6D5333] text-white text-[15px] sm:text-[16px] lg:text-[17px] font-normal px-4.5 sm:px-5 h-[40px] md:h-[42px] rounded-none shrink-0 leading-none tracking-normal inline-flex items-center justify-center">
                    Save ₹5,00,000
                  </span>
                </div>

                {/* Mobile Pricing Block (flex md:hidden) — Exactly matching user's mobile image */}
                <div
                  className="flex md:hidden flex-col gap-2 w-full select-none"
                  style={{ fontFamily: "'Times New Roman', Times, serif" }}
                >
                  {/* Row 1: Current Price scaled by 50% (32px * 1.5 = 48px) + Solid Info Trigger */}
                  <div className="flex items-center gap-2.5">
                    <span className="text-[48px] text-[#6D5333] leading-none tracking-tight font-normal">
                      ₹20,00,000.00
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPriceInfo(!showPriceInfo)}
                      aria-label="Price Details"
                      className="cursor-pointer flex items-center justify-center p-0.5"
                    >
                      <svg
                        className="w-[22px] h-[22px] fill-[#6D5333]"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Row 2: Scaled Strikethrough Price on Left, Scaled Save Badge on Right */}
                  <div className="flex items-center justify-between w-full pt-1">
                    <span className="text-[30px] text-[#9E8E7D] line-through font-normal">
                      ₹25,00,000.00
                    </span>
                    <span className="bg-[#6D5333] text-white text-[16px] font-normal px-4 h-[42px] rounded-none leading-none tracking-normal inline-flex items-center justify-center">
                      Save ₹5,00,000
                    </span>
                  </div>
                </div>

                {showPriceInfo && (
                  <div className="absolute left-0 top-full mt-2 z-20 w-80 bg-[#DDD1C1] border border-[#BFAFA0] p-3 text-xs md:text-sm text-[#3E342B] shadow-lg animate-in fade-in duration-200">
                    <p className="leading-snug">
                      Price inclusive of all applicable luxury taxes, comprehensive mechanical inspection, and guaranteed horological certification.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Details Block: Trust Strip + Action Buttons */}
            <div>
              {/* Trust Verification Strip — Matches mobile reference image (border-t on mobile) */}
              <div className="border-t border-[#CDC3B5] md:border-b py-3 md:py-2.5 my-3 md:my-2">
                <div className="grid grid-cols-3 divide-x divide-[#CDC3B5] text-center">

                  {/* Item 1: 1 Year Written Warranty */}
                  <div className="flex flex-col items-center justify-center px-1 md:px-2">
                    <div className="h-6 md:h-8 lg:h-9 flex items-center justify-center">
                      <img
                        src="/assets/varified.png"
                        alt="1 Year Written Warranty"
                        className="h-6 md:h-8 lg:h-9 w-auto max-w-[32px] md:max-w-[34px] lg:max-w-[38px] object-contain"
                      />
                    </div>
                    <span className="text-[11px] md:text-[14px] lg:text-[15px] text-[#3E342B] font-medium tracking-wide mt-1 leading-tight">
                      1 Year Written Warranty
                    </span>
                  </div>

                  {/* Item 2: Authentic */}
                  <div className="flex flex-col items-center justify-center px-1 md:px-2">
                    <div className="h-6 md:h-8 lg:h-9 flex items-center justify-center">
                      <img
                        src="/assets/authentic.png"
                        alt="100% Authentic"
                        className="h-6 md:h-8 lg:h-9 w-auto max-w-[32px] md:max-w-[34px] lg:max-w-[38px] object-contain"
                      />
                    </div>
                    <span className="text-[11px] md:text-[14px] lg:text-[15px] text-[#3E342B] font-medium tracking-wide mt-1 leading-tight">
                      100% Authentic
                    </span>
                  </div>

                  {/* Item 3: Shipping */}
                  <div className="flex flex-col items-center justify-center px-1 md:px-2">
                    <div className="h-6 md:h-8 lg:h-9 flex items-center justify-center">
                      <img
                        src="/assets/shipping.png"
                        alt="All Over India Delivery"
                        className="h-6 md:h-8 lg:h-9 w-auto max-w-[32px] md:max-w-[34px] lg:max-w-[38px] object-contain"
                      />
                    </div>
                    <span className="text-[11px] md:text-[14px] lg:text-[15px] text-[#3E342B] font-medium tracking-wide mt-1 leading-tight">
                      All Over India Delivery
                    </span>
                  </div>

                </div>
              </div>

              {/* Action Buttons — 2 columns on mobile & desktop ("Enquire" & "Buy Now") */}
              <div className="grid grid-cols-2 gap-3 md:gap-3.5 mt-3 md:mt-3.5">
                <button
                  type="button"
                  onClick={() => setIsEnquiryModalOpen(true)}
                  className="h-[48px] md:h-[52px] lg:h-[56px] border border-[#6D5333] text-[#5C4831] hover:bg-[#6D5333]/10 active:bg-[#6D5333]/20 font-medium flex items-center justify-center transition-colors cursor-pointer text-[14px] md:text-[16px] font-sans tracking-wide"
                >
                  Enquire
                </button>
                <Link
                  href="/checkout?slug=rolex-cosmograph-daytona"
                  className="h-[48px] md:h-[52px] lg:h-[56px] bg-[#6D5333] hover:bg-[#574227] active:bg-[#4d3820] text-white font-medium flex items-center justify-center transition-colors cursor-pointer text-[14px] md:text-[16px] font-sans tracking-wide"
                >
                  Buy Now
                </Link>
              </div>

              {enableBespokeSourcing && (
                <button
                  type="button"
                  onClick={() => setIsBespokeModalOpen(true)}
                  className="w-full mt-2.5 h-[48px] md:h-[52px] border border-[#2C241E]/40 bg-[#EFE8DD] hover:bg-[#E2D6C6] text-[#2C241E] uppercase tracking-[0.16em] text-xs md:text-sm font-medium transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#5C4529]" />
                  <span>Request Bespoke Sourcing</span>
                </button>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Private Timepiece Enquiry Modal */}
      <TimepieceEnquiryModal
        isOpen={isEnquiryModalOpen}
        onClose={() => setIsEnquiryModalOpen(false)}
        timepiece={{
          slug: "rolex-cosmograph-daytona",
          title: "Rolex Cosmograph Daytona",
          brand: "Rolex",
          reference: "116508",
          price: 2000000,
          image: "/assets/Rolex Daytona.png",
        }}
      />

      {/* Bespoke Sourcing Commission Modal */}
      <BespokeSourcingModal
        isOpen={isBespokeModalOpen}
        onClose={() => setIsBespokeModalOpen(false)}
        timepiece={{
          slug: "rolex-cosmograph-daytona",
          title: "Rolex Cosmograph Daytona",
          brand: "Rolex",
          reference: "116508",
          price: 2000000,
          image: "/assets/Rolex Daytona.png",
        }}
      />
    </section>
  );
}
