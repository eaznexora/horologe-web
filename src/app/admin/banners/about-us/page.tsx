"use client";

import React from "react";
import BannerDeskLayout, { SlotConfig } from "@/components/admin/BannerDeskLayout";

const ABOUT_US_SLOTS: SlotConfig[] = [
  {
    slotKey: "about-hero",
    section: "1. Hero Visual",
    title: "About Us Opening Hero Visual",
    description: "Full-bleed opening hero banner or silent looping atelier/watchmaking MP4 video displayed at the top of /about-us.",
    defaultDesktop: "/assets/horologe%20store%201.png",
    defaultMobile: "/assets/horologe%20store%201.png",
    recommendedDims: "Desktop: 1920 × 900 px | Mobile: 900 × 1200 px",
    mediaType: "image",
    hasMobileOverride: true,
  },
  {
    slotKey: "about-heritage-visual",
    section: "2. Heritage & Craftsmanship Showcase",
    title: "Origin Story Craftsmanship Portrait Visual",
    description: "Asymmetric portrait visual (image or video) displayed alongside the Origin Story narrative and Kala Ghoda atelier bench description.",
    defaultDesktop: "/assets/horologe%20store%201.png",
    defaultMobile: "/assets/horologe%20store%201.png",
    recommendedDims: "800 × 1000 px (Portrait 4:5)",
    mediaType: "image",
    hasMobileOverride: true,
  },
  {
    slotKey: "about-atelier-film",
    section: "3. Atelier Film / Philosophy Visual",
    title: "The Atelier Craftsmanship Film / Banner",
    description: "Mid-page wide editorial video or macro mechanical movement panoramic banner across the calibration atelier section.",
    defaultDesktop: "/assets/CTA-desktop.png",
    defaultMobile: "/assets/CTA-desktop.png",
    recommendedDims: "1440 × 680 px (Cinematic 21:9 / 16:9)",
    mediaType: "image",
    hasMobileOverride: true,
  },
  {
    slotKey: "about-salon-cta",
    section: "4. Private Boutique CTA Banner",
    title: "Bottom Boutique Invitation Banner",
    description: "Closing full-width editorial banner inviting collectors to the Kala Ghoda boutique or online timepiece collections.",
    defaultDesktop: "/assets/own-time-desktop.png",
    defaultMobile: "/assets/own-time-mobile.png",
    recommendedDims: "1280 × 320 px (Panoramic Banner)",
    mediaType: "image",
    hasMobileOverride: true,
  },
];

export default function AboutUsBannerDeskPage() {
  return (
    <BannerDeskLayout
      pageKey="about-us"
      pageTitle="About Us Banner Desk"
      breadcrumbLabel="About Us Page"
      pageSubtitle="Configure responsive opening hero video/banners, origin story craftsmanship visuals, mid-page atelier calibration films, and closing boutique invitation banners for /about-us."
      storefrontHref="/about-us"
      slots={ABOUT_US_SLOTS}
    />
  );
}
