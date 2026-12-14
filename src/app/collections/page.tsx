import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/Header";
import CollectionsHero from "@/components/collections/CollectionsHero";
import CategoryCards from "@/components/collections/CategoryCards";
import ProductGrid from "@/components/collections/ProductGrid";
import SourcingBanner from "@/components/collections/SourcingBanner";
import Footer from "@/components/Footer";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteBanner } from "@/models/SiteBanner";
import { fetchCatalogProducts } from "@/lib/catalog";
import { normalizeMediaUrl } from "@/lib/imageUrl";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Collections | HOROLOGE ROYALE",
  description: "Explore exceptional luxury timepieces, captured through our lens at Horologe Royale.",
};

async function getCollectionsBanners() {
  try {
    await connectToDatabase();
    const records = await SiteBanner.find({ page: "collections" }).lean();
    const map: Record<
      string,
      { desktopUrl: string; mobileUrl: string; linkUrl: string; mediaType: "image" | "video"; isActive?: boolean }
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
    console.error("Error loading collections banners on SSR:", error);
    return {};
  }
}

interface CollectionsPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function CollectionsPage({ searchParams }: CollectionsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const category = typeof resolvedSearchParams.category === "string" ? resolvedSearchParams.category : undefined;
  const sub =
    typeof resolvedSearchParams.sub === "string"
      ? resolvedSearchParams.sub
      : typeof resolvedSearchParams.subCategory === "string"
      ? resolvedSearchParams.subCategory
      : undefined;
  const brand =
    typeof resolvedSearchParams.brand === "string"
      ? resolvedSearchParams.brand
      : typeof resolvedSearchParams.watchCategory === "string"
      ? resolvedSearchParams.watchCategory
      : undefined;
  const sort = typeof resolvedSearchParams.sort === "string" ? resolvedSearchParams.sort : undefined;
  const status = typeof resolvedSearchParams.status === "string" ? resolvedSearchParams.status : undefined;
  const search =
    typeof resolvedSearchParams.search === "string"
      ? resolvedSearchParams.search
      : typeof resolvedSearchParams.q === "string"
      ? resolvedSearchParams.q
      : undefined;

  const [banners, initialCatalog] = await Promise.all([
    getCollectionsBanners(),
    fetchCatalogProducts({
      page: 1,
      limit: 12,
      category,
      sub,
      brand,
      status,
      sort,
      search,
    }),
  ]);

  return (
    <main className="min-h-screen bg-[#E7DDD2] text-black overflow-x-hidden flex flex-col">
      <Header />
      <div className="pt-20 md:pt-24 lg:pt-28">
        <CollectionsHero banners={banners} />
        <CategoryCards banners={banners} />
        <Suspense fallback={<div className="min-h-[400px] bg-[#E7DDD2]" />}>
          <ProductGrid
            initialProducts={initialCatalog.products}
            initialTotalCount={initialCatalog.totalCount}
            initialHasMore={initialCatalog.hasMore}
            defaultCategory={category}
          />
        </Suspense>
        <SourcingBanner />
      </div>
      <Footer hideTopStrip />
    </main>
  );
}
