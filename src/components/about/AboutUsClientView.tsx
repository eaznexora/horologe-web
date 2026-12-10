"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ABOUT_HERO_CONTENT,
  MAISON_KEY_FIGURES,
  MAISON_ORIGIN_STORY,
  MAISON_ATELIER_FILM_CONTENT,
  MAISON_CHAPTERS,
  MAISON_PILLARS,
  MAISON_SALON_CTA,
} from "@/data/aboutContent";
import TextReveal from "./TextReveal";
import HeritageTimeline from "./HeritageTimeline";
import PillarsShowcase from "./PillarsShowcase";
import LazyVideo from "@/components/LazyVideo";
import { normalizeMediaUrl } from "@/lib/imageUrl";
import { isVideoMedia } from "@/lib/bannerMedia";

const LUXURY_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1.0];

interface BannerData {
  desktopUrl: string;
  mobileUrl: string;
  linkUrl: string;
  mediaType: "image" | "video";
  isActive?: boolean;
}

interface AboutUsClientViewProps {
  banners?: Record<string, BannerData>;
}

function normalizeBannerPair(desktop?: string, mobile?: string, fallback = "") {
  const desktopUrl = normalizeMediaUrl(desktop, fallback);
  const mobileUrl = normalizeMediaUrl(mobile, desktopUrl);
  return { desktopUrl, mobileUrl };
}

export default function AboutUsClientView({ banners = {} }: AboutUsClientViewProps) {
  // 1. Hero visual configuration (about-hero)
  const heroBanner = banners["about-hero"];
  const isHeroActive = heroBanner?.isActive !== false;
  const { desktopUrl: heroDesktop, mobileUrl: heroMobile } = normalizeBannerPair(
    heroBanner?.desktopUrl,
    heroBanner?.mobileUrl,
    ABOUT_HERO_CONTENT.defaultMediaUrl
  );
  const heroIsVideo = isVideoMedia(heroDesktop, heroBanner?.mediaType || "video");

  // 2. Heritage & Craftsmanship Showcase visual configuration (about-heritage-visual / about-craftsmanship-visual / about-origin-story)
  const heritageBanner =
    banners["about-heritage-visual"] ||
    banners["about-craftsmanship-visual"] ||
    banners["about-origin-story"];
  const isHeritageActive = heritageBanner?.isActive !== false;
  const { desktopUrl: heritageDesktop, mobileUrl: heritageMobile } = normalizeBannerPair(
    heritageBanner?.desktopUrl,
    heritageBanner?.mobileUrl,
    MAISON_ORIGIN_STORY.image
  );
  const heritageIsVideo = isVideoMedia(heritageDesktop, heritageBanner?.mediaType || "image");
  const heritageLink = isHeritageActive ? heritageBanner?.linkUrl?.trim() : undefined;

  // 3. Mid-page Atelier film configuration (about-atelier-film)
  const atelierBanner = banners["about-atelier-film"];
  const isAtelierActive = atelierBanner?.isActive !== false;
  const { desktopUrl: atelierDesktop, mobileUrl: atelierMobile } = normalizeBannerPair(
    atelierBanner?.desktopUrl,
    atelierBanner?.mobileUrl,
    MAISON_ATELIER_FILM_CONTENT.defaultMediaUrl
  );
  const atelierIsVideo = isVideoMedia(atelierDesktop, atelierBanner?.mediaType || "image");
  const atelierLink = isAtelierActive ? atelierBanner?.linkUrl?.trim() : undefined;

  // 4. Bottom Salon CTA banner configuration (about-salon-cta)
  const salonBanner = banners["about-salon-cta"];
  const isSalonActive = salonBanner?.isActive !== false;
  const { desktopUrl: salonDesktop, mobileUrl: salonMobile } = normalizeBannerPair(
    salonBanner?.desktopUrl,
    salonBanner?.mobileUrl,
    MAISON_SALON_CTA.defaultMediaUrl
  );
  const salonLink = salonBanner?.linkUrl?.trim() || MAISON_SALON_CTA.primaryButtonHref;
  const salonIsVideo = isVideoMedia(salonDesktop, salonBanner?.mediaType || "image");

  // Parallax scroll controls for Hero Media
  const { scrollY } = useScroll();
  const heroParallaxY = useTransform(scrollY, [0, 800], [0, 90]);

  // Parallax scroll controls for Atelier Film Frame
  const atelierRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: atelierProgress } = useScroll({
    target: atelierRef,
    offset: ["start end", "end start"],
  });
  const atelierParallaxY = useTransform(atelierProgress, [0, 1], [-25, 25]);

  return (
    <div className="w-full text-[#2C241E] font-sans selection:bg-[#5C4529] selection:text-[#FAF6F0] pt-20 sm:pt-24 lg:pt-28">
      {/* ========================================================================= */}
      {/* SECTION 1: FULL-BLEED CINEMATIC HERO BANNER / VIDEO                      */}
      {/* ========================================================================= */}
      <section className="relative w-full min-h-[76vh] sm:min-h-[84vh] lg:min-h-[90vh] flex items-end overflow-hidden bg-[#1C1713]">
        {/* Parallax Background Media Frame (Rendered when active) */}
        {isHeroActive && heroDesktop && (
          <motion.div
            style={{ y: heroParallaxY }}
            className="absolute inset-0 w-full h-[115%] -top-[7%] select-none pointer-events-none"
          >
            {heroIsVideo ? (
              <>
                <LazyVideo
                  src={heroDesktop}
                  priority
                  viewport="desktop"
                  wrapperClassName="hidden md:block relative w-full h-full bg-[#1C1713] overflow-hidden"
                  className="w-full h-full object-cover object-center"
                />
                <LazyVideo
                  src={heroMobile}
                  priority
                  viewport="mobile"
                  wrapperClassName="md:hidden relative w-full h-full bg-[#1C1713] overflow-hidden"
                  className="w-full h-full object-cover object-center"
                />
              </>
            ) : (
              <picture className="w-full h-full">
                {heroMobile && (
                  <source media="(max-width: 639px)" srcSet={heroMobile} />
                )}
                <img
                  src={heroDesktop}
                  alt="Horologe Royale Atelier Staging"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </picture>
            )}

            {/* Deep Espresso Atmospheric Vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C1713]/95 via-[#1C1713]/60 to-[#1C1713]/40 pointer-events-none" />
            <div className="absolute inset-0 bg-black/25 pointer-events-none" />
          </motion.div>
        )}

        {/* Hero Content Container */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 pb-14 sm:pb-20 lg:pb-24 pt-32 sm:pt-36">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="max-w-3xl"
          >
            {/* Main Headline (Clean opening without eyebrow) */}
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl xl:text-6xl text-[#FAF6F0] leading-[1.08] tracking-tight uppercase break-words">
              {ABOUT_HERO_CONTENT.headline}
            </h1>

            {/* Subheadline */}
            <p className="text-sm sm:text-base lg:text-lg text-[#D4C6B3] mt-5 leading-relaxed font-sans max-w-2xl break-words">
              {ABOUT_HERO_CONTENT.subheadline}
            </p>

            {/* Dual Sharp CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 mt-8 pt-2">
              <Link
                href={ABOUT_HERO_CONTENT.primaryCtaHref}
                className="inline-flex items-center justify-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] transition-colors group"
              >
                <span>{ABOUT_HERO_CONTENT.primaryCtaText}</span>
                <span className="group-hover:translate-x-1.5 transition-transform duration-200">
                  &rarr;
                </span>
              </Link>

              <Link
                href={ABOUT_HERO_CONTENT.secondaryCtaHref}
                className="inline-flex items-center justify-center gap-2 border border-[#DFCFC0]/60 hover:border-[#FAF6F0] bg-black/25 hover:bg-black/40 backdrop-blur-xs text-[#FAF6F0] rounded-none px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] transition-colors"
              >
                <span>{ABOUT_HERO_CONTENT.secondaryCtaText}</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 2: PROVENANCE SPECIFICATION STRIP (4 STATS)                       */}
      {/* ========================================================================= */}
      <section className="w-full bg-[#EFE8DD] border-y border-[#5C4529]/20">
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#5C4529]/20">
            {MAISON_KEY_FIGURES.map((figure, idx) => (
              <div
                key={idx}
                className={`py-8 sm:py-10 ${
                  idx % 2 === 0 ? "pr-4 sm:px-6" : "pl-4 sm:px-6"
                } first:pl-0 last:pr-0 flex flex-col justify-center group`}
              >
                <span className="font-['Times_New_Roman',serif] text-3xl sm:text-4xl lg:text-[42px] leading-tight text-[#2C241E] font-normal tracking-tight group-hover:text-[#5C4529] transition-colors">
                  {figure.value}
                </span>
                <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] text-[#5C4529] mt-2 font-semibold font-sans">
                  {figure.label}
                </span>
                {figure.sublabel && (
                  <span className="text-[10px] text-[#7A6C5E] mt-1 font-mono tracking-wider">
                    {figure.sublabel}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* MASTER EDITORIAL RAIL (CONSISTENT max-w-5xl CONTAINER)                    */}
      {/* ========================================================================= */}
      <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-20 sm:space-y-28">
        {/* ======================================================================= */}
        {/* SECTION 3: ASYMMETRIC EDITORIAL STORY SPLIT & KINETIC REVEAL           */}
        {/* ======================================================================= */}
        <section className="w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Craftsmanship Portrait Photograph Frame (rendered if active) */}
            {isHeritageActive && heritageDesktop && (
              <div className="lg:col-span-5 w-full flex flex-col justify-center">
                <div className="relative aspect-[4/5] sm:aspect-[4/5] lg:aspect-auto lg:h-full lg:min-h-[540px] w-full border border-[#5C4529]/20 bg-[#EFE8DD] rounded-none overflow-hidden group shadow-none">
                  {heritageLink ? (
                    <Link href={heritageLink} className="block w-full h-full relative">
                      {heritageIsVideo ? (
                        <>
                          <LazyVideo
                            src={heritageDesktop}
                            viewport="desktop"
                            wrapperClassName="hidden md:block relative w-full h-full bg-[#EFE8DD] overflow-hidden"
                            className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-1000 ease-out"
                          />
                          <LazyVideo
                            src={heritageMobile}
                            viewport="mobile"
                            wrapperClassName="md:hidden relative w-full h-full bg-[#EFE8DD] overflow-hidden"
                            className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-1000 ease-out"
                          />
                        </>
                      ) : (
                        <picture className="w-full h-full block">
                          {heritageMobile && (
                            <source media="(max-width: 639px)" srcSet={heritageMobile} />
                          )}
                          <img
                            src={heritageDesktop}
                            alt="Horologe Royale Atelier Bench"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-1000 ease-out"
                          />
                        </picture>
                      )}
                    </Link>
                  ) : heritageIsVideo ? (
                    <>
                      <LazyVideo
                        src={heritageDesktop}
                        viewport="desktop"
                        wrapperClassName="hidden md:block relative w-full h-full bg-[#EFE8DD] overflow-hidden"
                        className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-1000 ease-out"
                      />
                      <LazyVideo
                        src={heritageMobile}
                        viewport="mobile"
                        wrapperClassName="md:hidden relative w-full h-full bg-[#EFE8DD] overflow-hidden"
                        className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-1000 ease-out"
                      />
                    </>
                  ) : (
                    <picture className="w-full h-full block">
                      {heritageMobile && (
                        <source media="(max-width: 639px)" srcSet={heritageMobile} />
                      )}
                      <img
                        src={heritageDesktop}
                        alt="Horologe Royale Atelier Bench"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-center scale-105 group-hover:scale-110 transition-transform duration-1000 ease-out"
                      />
                    </picture>
                  )}
                  <div className="absolute inset-0 bg-black/10 pointer-events-none" />

                  {/* Subtitle Tag */}
                  <div className="absolute bottom-3 left-3 bg-[#1C1713]/90 text-[#FAF6F0] px-3 py-1 text-[10px] uppercase tracking-widest font-mono z-10">
                    {MAISON_ORIGIN_STORY.imageCaption}
                  </div>
                </div>
              </div>
            )}

            {/* Right Column: Narrative Typography & Kinetic Philosophy Quote */}
            <div
              className={`${
                isHeritageActive && heritageDesktop
                  ? "lg:col-span-7"
                  : "lg:col-span-12 max-w-3xl mx-auto"
              } flex flex-col justify-center space-y-6`}
            >
              <div>
                <span className="text-xs uppercase tracking-[0.22em] text-[#9D7E50] font-semibold block">
                  {MAISON_ORIGIN_STORY.sectionEyebrow}
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#1C1A17] tracking-tight uppercase mt-2.5 leading-tight break-words">
                  {MAISON_ORIGIN_STORY.title}
                </h2>
              </div>

              {/* Story Narrative */}
              <div className="space-y-4 text-[15px] sm:text-[16px] text-[#4A3E34] leading-[1.8] font-sans break-words">
                {MAISON_ORIGIN_STORY.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {/* 21st.dev Kinetic Word Reveal Pull Quote */}
              <div className="border-l-2 border-[#5C4529] bg-[#EFE8DD] p-6 sm:p-7 rounded-none mt-4">
                <TextReveal
                  as="blockquote"
                  className="font-serif italic text-base sm:text-lg text-[#2C241E] leading-relaxed break-words"
                  delay={0.1}
                >
                  {MAISON_ORIGIN_STORY.pullQuote}
                </TextReveal>
                <div className="mt-3 flex items-center gap-2">
                  <span className="w-5 h-[1.5px] bg-[#9D7E50]" />
                  <span className="font-['Times_New_Roman',serif] text-xs uppercase tracking-widest text-[#7A6C5E]">
                    Horologe Royale Atelier • Mumbai
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ======================================================================= */}
        {/* SECTION 4: FULL-WIDTH ATELIER FEATURE FILM WITH TACTILE PARALLAX        */}
        {/* ======================================================================= */}
        {isAtelierActive && atelierDesktop && (
          <section ref={atelierRef} className="w-full">
            <div className="relative aspect-[16/10] sm:aspect-[21/9] w-full rounded-none border border-[#5C4529]/20 overflow-hidden bg-[#1C1713]">
              {atelierLink ? (
                <Link href={atelierLink} className="block w-full h-full relative group">
                  <motion.div
                    style={{ y: atelierParallaxY }}
                    className="absolute inset-0 w-full h-[115%] -top-[7.5%]"
                  >
                    {atelierIsVideo ? (
                      <>
                        <LazyVideo
                          src={atelierDesktop}
                          viewport="desktop"
                          wrapperClassName="hidden md:block relative w-full h-full bg-[#1C1713] overflow-hidden"
                          className="w-full h-full object-cover object-center"
                        />
                        <LazyVideo
                          src={atelierMobile}
                          viewport="mobile"
                          wrapperClassName="md:hidden relative w-full h-full bg-[#1C1713] overflow-hidden"
                          className="w-full h-full object-cover object-center"
                        />
                      </>
                    ) : (
                      <picture className="w-full h-full">
                        {atelierMobile && (
                          <source media="(max-width: 639px)" srcSet={atelierMobile} />
                        )}
                        <img
                          src={atelierDesktop}
                          alt="Atelier Horology Calibration"
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-center"
                        />
                      </picture>
                    )}
                  </motion.div>

                  {/* Dark Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1713]/90 via-transparent to-transparent pointer-events-none group-hover:from-[#1C1713]/70 transition-colors" />

                  {/* Bottom Caption Strip */}
                  <div className="absolute bottom-0 inset-x-0 bg-[#1C1713]/90 text-[#C6B29A] text-[11px] sm:text-xs tracking-[0.2em] uppercase py-3.5 px-5 text-center font-medium border-t border-white/10 z-10">
                    {MAISON_ATELIER_FILM_CONTENT.caption}
                  </div>
                </Link>
              ) : (
                <>
                  <motion.div
                    style={{ y: atelierParallaxY }}
                    className="absolute inset-0 w-full h-[115%] -top-[7.5%]"
                  >
                    {atelierIsVideo ? (
                      <>
                        <LazyVideo
                          src={atelierDesktop}
                          viewport="desktop"
                          wrapperClassName="hidden md:block relative w-full h-full bg-[#1C1713] overflow-hidden"
                          className="w-full h-full object-cover object-center"
                        />
                        <LazyVideo
                          src={atelierMobile}
                          viewport="mobile"
                          wrapperClassName="md:hidden relative w-full h-full bg-[#1C1713] overflow-hidden"
                          className="w-full h-full object-cover object-center"
                        />
                      </>
                    ) : (
                      <picture className="w-full h-full">
                        {atelierMobile && (
                          <source media="(max-width: 639px)" srcSet={atelierMobile} />
                        )}
                        <img
                          src={atelierDesktop}
                          alt="Atelier Horology Calibration"
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-center"
                        />
                      </picture>
                    )}
                  </motion.div>

                  {/* Dark Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1713]/90 via-transparent to-transparent pointer-events-none" />

                  {/* Bottom Caption Strip */}
                  <div className="absolute bottom-0 inset-x-0 bg-[#1C1713]/90 text-[#C6B29A] text-[11px] sm:text-xs tracking-[0.2em] uppercase py-3.5 px-5 text-center font-medium border-t border-white/10">
                    {MAISON_ATELIER_FILM_CONTENT.caption}
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* ======================================================================= */}
        {/* SECTION 5: 21ST.DEV INTERACTIVE CRAFTSMANSHIP PILLARS SHOWCASE          */}
        {/* ======================================================================= */}
        <section className="w-full">
          <PillarsShowcase pillars={MAISON_PILLARS} />
        </section>

        {/* ======================================================================= */}
        {/* SECTION 6: 21ST.DEV SCROLL-LINKED MAISON HERITAGE TIMELINE              */}
        {/* ======================================================================= */}
        <section className="w-full">
          <HeritageTimeline chapters={MAISON_CHAPTERS} />
        </section>

        {/* ======================================================================= */}
        {/* SECTION 7: CLOSING SALON & COLLECTION INVITATION BANNER                  */}
        {/* ======================================================================= */}
        {isSalonActive && (
          <section className="w-full pt-4">
            <div className="w-full bg-[#1C1713] text-[#FAF6F0] rounded-none border border-[#2C241E] relative overflow-hidden p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              {/* Background Media + Gradient Veil */}
              {salonDesktop && (
                <div className="absolute inset-0 select-none pointer-events-none">
                  {salonIsVideo ? (
                    <>
                      <LazyVideo
                        src={salonDesktop}
                        viewport="desktop"
                        wrapperClassName="hidden md:block relative w-full h-full bg-[#1C1713] overflow-hidden"
                        className="w-full h-full object-cover object-right"
                      />
                      <LazyVideo
                        src={salonMobile}
                        viewport="mobile"
                        wrapperClassName="md:hidden relative w-full h-full bg-[#1C1713] overflow-hidden"
                        className="w-full h-full object-cover object-right"
                      />
                    </>
                  ) : (
                    <picture className="w-full h-full">
                      {salonMobile && (
                        <source media="(max-width: 639px)" srcSet={salonMobile} />
                      )}
                      <img
                        src={salonDesktop}
                        alt="Horologe Royale Boutique Invitation"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-right"
                      />
                    </picture>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#1C1713] via-[#1C1713]/90 to-[#1C1713]/60" />
                </div>
              )}

              {/* Left Copy Block */}
              <div className="relative z-10 max-w-xl space-y-3">
                <span className="text-xs uppercase tracking-[0.22em] text-[#C6B29A] font-semibold block">
                  {MAISON_SALON_CTA.eyebrow}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#FAF6F0] uppercase tracking-tight leading-tight break-words">
                  {MAISON_SALON_CTA.headline}
                </h3>
                <p className="text-xs sm:text-sm text-[#C6B29A] leading-relaxed font-sans break-words pt-1">
                  {MAISON_SALON_CTA.subtitle}
                </p>
              </div>

              {/* Right Buttons with Refined Luxury Contrast */}
              <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0 w-full sm:w-auto">
                <Link
                  href={salonLink}
                  className="inline-flex items-center justify-center gap-2 bg-[#2C241E] text-[#EFE8DD] hover:bg-[#5C4529] border border-[#5C4529]/40 hover:border-[#5C4529] rounded-none px-7 py-4 text-xs uppercase tracking-[0.2em] font-semibold transition-colors duration-500 group"
                >
                  <span>{MAISON_SALON_CTA.primaryButtonText}</span>
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">
                    &rarr;
                  </span>
                </Link>

                <Link
                  href={MAISON_SALON_CTA.secondaryButtonHref}
                  className="inline-flex items-center justify-center gap-2 border border-[#DFCFC0]/60 hover:border-[#FAF6F0] bg-black/30 hover:bg-black/50 text-[#FAF6F0] rounded-none px-6 py-4 text-xs uppercase tracking-[0.2em] font-semibold transition-colors duration-500"
                >
                  <span>{MAISON_SALON_CTA.secondaryButtonText}</span>
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
