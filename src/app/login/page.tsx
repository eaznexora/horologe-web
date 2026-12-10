import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteBanner } from "@/models/SiteBanner";
import { normalizeMediaUrl } from "@/lib/imageUrl";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Sign In | HOROLOGE ROYALE",
  description:
    "Sign in to access your Horologe Royale client account, manage private vault orders, and connect with our horology concierge.",
};

async function getAuthBanners() {
  try {
    await connectToDatabase();
    const records = await SiteBanner.find({ page: "auth" }).lean();
    const map: Record<
      string,
      { desktopUrl: string; mobileUrl: string; linkUrl: string; mediaType: "image" | "video" }
    > = {};
    records.forEach((item: any) => {
      map[item.slotKey] = {
        desktopUrl: normalizeMediaUrl(item.desktopUrl),
        mobileUrl: normalizeMediaUrl(item.mobileUrl),
        linkUrl: item.linkUrl || "",
        mediaType: item.mediaType || "video",
      };
    });
    return map;
  } catch (error) {
    console.error("Error loading auth banners on SSR:", error);
    return {};
  }
}

export default async function LoginPage() {
  const banners = await getAuthBanners();

  return (
    <main className="min-h-screen bg-[#FAF6F0] text-[#2C241E] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <AuthCard initialMode="signin" banners={banners} />
    </main>
  );
}
