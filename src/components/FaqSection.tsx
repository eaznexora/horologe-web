"use client";

import React, { useState } from "react";
import BannerLink from "@/components/BannerLink";
import LazyVideo from "@/components/LazyVideo";
import { isVideoMedia } from "@/lib/bannerMedia";

const faqItems = [
  {
    id: 1,
    question: "How does Horologe Royale guarantee the authenticity of every timepiece?",
    answer:
      "Every watch undergoes a rigorous multi-point mechanical and provenance inspection by our certified master horologists. We verify serial numbers, movement calibres, case integrity, and archival records. Every purchase is backed by our lifetime authenticity guarantee and Horologe Royale certification.",
  },
  {
    id: 2,
    question: "Can I inspect a watch in person before acquisition?",
    answer:
      "Yes. Clients are welcome to schedule a private viewing appointment at our boutique in Kala Ghoda, Fort, Mumbai. Our concierge desk prepares the timepiece for private hands-on examination in a discreet, secure atelier.",
  },
  {
    id: 3,
    question: "What is the process for selling or consigning a luxury watch?",
    answer:
      "Submit your watch details through our online valuation portal or visit our boutique. Within 24 hours, our acquisitions team provides a competitive market valuation. Once inspected in person, settlement is executed immediately via secure bank transfer.",
  },
  {
    id: 4,
    question: "How are timepieces packaged and delivered across India?",
    answer:
      "All shipments are fully insured and handled exclusively by specialized armored courier partners, including BVC Logistics and Sequel Logistics. Each delivery requires direct recipient ID verification and a recorded signature upon handover.",
  },
  {
    id: 5,
    question: "Do all watches come with original factory box and papers?",
    answer:
      "Each listing clearly states its exact scope of delivery (e.g., Full Set, Watch with Papers, or Archive Extraction). Regardless of original documentation presence, every timepiece is delivered in a handcrafted Horologe Royale collector vault box with an authenticated condition certificate and mechanical warranty.",
  },
];

interface FaqSectionProps {
  banners?: Record<string, { desktopUrl?: string; mobileUrl?: string; linkUrl?: string; mediaType?: string }>;
}

export default function FaqSection({ banners = {} }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqSlot = banners?.["faq-storefront"];
  const desktopStorefront = faqSlot?.desktopUrl || "/assets/FAQS-desktop.png";
  const mobileStorefront = faqSlot?.mobileUrl || desktopStorefront || "/assets/FAQS-mobile.png";
  const faqLink = faqSlot?.linkUrl?.trim();

  const desktopMedia = isVideoMedia(desktopStorefront, faqSlot?.mediaType) ? (
    <LazyVideo
      src={desktopStorefront}
      autoPlay
      muted
      loop
      playsInline
      priority
      viewport="desktop"
      className="w-full h-full object-cover object-center block"
    />
  ) : (
    <img
      src={desktopStorefront}
      alt="Horologe Royale Storefront"
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover object-center block"
    />
  );

  const mobileMedia = isVideoMedia(mobileStorefront, faqSlot?.mediaType) ? (
    <LazyVideo
      src={mobileStorefront}
      autoPlay
      muted
      loop
      playsInline
      priority
      viewport="mobile"
      className="w-full h-full object-cover object-top block"
    />
  ) : (
    <img
      src={mobileStorefront}
      alt="Horologe Royale Storefront"
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover object-top block"
    />
  );

  const toggleAccordion = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section id="faqs" className="w-full bg-[#E7DDD2] relative overflow-hidden scroll-mt-24">
      {/* =========================================
          DESKTOP VIEW (hidden md:flex)
          ========================================= */}
      <div className="hidden md:flex w-full items-stretch overflow-hidden">
        {/* Left Column (Storefront Visual - preserved exactly) */}
        <div className="w-[28%] lg:w-[30%] xl:w-[29%] max-w-[380px] lg:max-w-[420px] relative self-stretch select-none flex-shrink-0">
          {faqLink ? (
            <BannerLink href={faqLink} className="block w-full h-full cursor-pointer">
              {desktopMedia}
            </BannerLink>
          ) : (
            desktopMedia
          )}
        </div>

        {/* Right Column: FAQ Content */}
        {/* pl-6 lg:pl-8 xl:pl-10 moves text left; pr-0 lets divider line touch right screen border */}
        {/* pt-6 lg:pt-8 and justify-start move text up and ensure no text surpasses image bottom */}
        <div className="flex-1 bg-[#E7DDD2] pl-6 lg:pl-8 xl:pl-10 pr-0 pt-6 lg:pt-8 pb-4 flex flex-col justify-start">
          {/* Section Header (scaled 50% more, moved up and left) */}
          <h2 className="font-serif font-normal uppercase tracking-tight leading-[0.98] text-[54px] lg:text-[66px] xl:text-[72px] mb-4 lg:mb-5">
            <span className="block text-[#1C1A17]">FREQUENTLY ASKED</span>
            <span className="block text-[#9D7E50]">QUESTIONS</span>
          </h2>

          {/* Accordion List (w-full so divider lines touch right border screen) */}
          <div className="w-full">
            {faqItems.map((item, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={item.id}
                  className="w-full border-b-[1.5px] border-[#B89658] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleAccordion(index)}
                    className="w-full text-left py-2.5 lg:py-3 pr-8 lg:pr-14 flex items-center justify-between cursor-pointer focus:outline-none group select-none"
                    aria-expanded={isOpen}
                  >
                    <span className="text-[23px] lg:text-[26px] font-sans font-normal text-[#1C1A17] tracking-tight leading-snug group-hover:text-[#9D7E50] transition-colors duration-200">
                      {item.question}
                    </span>
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="text-[17px] lg:text-[19px] font-sans text-[#3D352E] leading-relaxed pt-1 pb-3 pr-8 lg:pr-16 max-w-[760px]">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* =========================================
          MOBILE VIEW (block md:hidden)
          ========================================= */}
      <div className="block md:hidden w-full">
        {/* Top: Storefront Image */}
        <div className="w-full h-[260px] sm:h-[300px] overflow-hidden select-none">
          {faqLink ? (
            <BannerLink href={faqLink} className="block w-full h-full cursor-pointer">
              {mobileMedia}
            </BannerLink>
          ) : (
            mobileMedia
          )}
        </div>

        {/* Bottom: FAQ Content */}
        <div className="px-5 pt-7 pb-10 bg-[#E7DDD2]">
          {/* Section Header: FREQUENTLY on line 1, ASKED QUESTIONS on line 2 */}
          <h2 
            className="font-serif font-normal uppercase tracking-tight mb-6 text-[43px]"
            style={{ fontSize: '43px', lineHeight: 1.04 }}
          >
            <span className="block text-[#1C1A17]">FREQUENTLY</span>
            <span className="text-[#1C1A17]">ASKED </span>
            <span className="text-[#9D7E50]">QUESTIONS</span>
          </h2>

          {/* Accordion List */}
          <div className="w-full">
            {faqItems.map((item, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={item.id}
                  className="w-full border-b-[1.5px] border-[#B89658] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleAccordion(index)}
                    className="w-full text-left py-4 flex items-center justify-between cursor-pointer focus:outline-none select-none"
                    aria-expanded={isOpen}
                  >
                    <span 
                      className="font-sans font-normal text-[#1C1A17] tracking-tight text-[27px]"
                      style={{ fontSize: '27px', lineHeight: 1.25 }}
                    >
                      {item.question}
                    </span>
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p 
                        className="font-sans text-[#3D352E] leading-relaxed pt-2 pb-5 text-[22px]"
                        style={{ fontSize: '22px', lineHeight: 1.5 }}
                      >
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
