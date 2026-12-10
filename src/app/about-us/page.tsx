import React from "react";
import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AboutUsClientView from "@/components/about/AboutUsClientView";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteBanner } from "@/models/SiteBanner";
import { normalizeMediaUrl } from "@/lib/imageUrl";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "About Us | The Maison • HOROLOGE ROYALE",
  description:
    "Founded in Mumbai with devotion to Swiss haute horlogerie, Horologe Royale curates, authenticates, and preserves the world’s most storied mechanical timepieces.",
  alternates: {
    canonical: "/about-us",
  },
  openGraph: {
    title: "About Us | The Maison • HOROLOGE ROYALE",
    description:
      "Founded in Mumbai with devotion to Swiss haute horlogerie, Horologe Royale curates, authenticates, and preserves the world’s most storied mechanical timepieces.",
    url: "/about-us",
    images: [
      {
        url: "/assets/horologe%20store%201.png",
        width: 1200,
        height: 630,
        alt: "Horologe Royale Boutique & Atelier Mumbai",
      },
    ],
  },
};

async function getAboutUsBanners() {
  try {
    await connectToDatabase();
    const records = await SiteBanner.find({ page: "about-us" }).lean();
    const map: Record<
      string,
      {
        desktopUrl: string;
        mobileUrl: string;
        linkUrl: string;
        mediaType: "image" | "video";
        isActive?: boolean;
      }
    > = {};

    records.forEach((item: any) => {
      map[item.slotKey] = {
        desktopUrl: normalizeMediaUrl(item.desktopUrl),
        mobileUrl: normalizeMediaUrl(item.mobileUrl),
        linkUrl: item.linkUrl || "",
        mediaType: item.mediaType || "image",
        isActive: item.isActive !== false,
      };
    });

    return map;
  } catch (error) {
    console.error("Error loading about-us banners on SSR:", error);
    return {};
  }
}

export default async function AboutUsPage() {
  const banners = await getAboutUsBanners();

  return (
    <div className="min-h-screen bg-[#E7DDD2] text-[#2C241E] flex flex-col justify-between selection:bg-[#5C4529] selection:text-[#FAF6F0] relative overflow-x-hidden font-sans">
      <Header />

      <main className="w-full flex-1">
        <AboutUsClientView banners={banners} />
      </main>

      <Footer hideTopStrip />
    </div>
  );
}

