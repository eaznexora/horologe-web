import { cache } from "react";
import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TimepieceOverview from "@/components/timepiece/TimepieceOverview";
import TimepieceSpecifications from "@/components/timepiece/TimepieceSpecifications";
import DynamicTimepieceOverview from "@/components/timepiece/DynamicTimepieceOverview";
import DynamicTimepieceSpecifications from "@/components/timepiece/DynamicTimepieceSpecifications";
import CustomerReviews from "@/components/timepiece/CustomerReviews";
import { connectToDatabase } from "@/lib/mongodb";
import { Timepiece } from "@/models/Timepiece";
import { normalizeMediaUrl, normalizeProductImageUrl } from "@/lib/imageUrl";
import { healTimepieceDataUriImages } from "@/lib/productMedia";
import { formatINR } from "@/lib/currency";
import "@/models/Category";
import "@/models/WatchCategory";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "https://horologeroyale.com")
    .trim()
    .replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

function toAbsoluteHttpsUrl(assetPath: string | undefined, siteUrl: string): string {
  const normalized = normalizeMediaUrl(assetPath, "/logo.png");
  if (/^https?:\/\//i.test(normalized)) {
    return normalized;
  }
  const cleanPath = (normalized.startsWith("/") ? normalized : `/${normalized}`).replace(
    / /g,
    "%20"
  );
  return `${siteUrl}${cleanPath}`;
}

const getNormalizedTimepieceBySlug = cache(async (slug: string) => {
  await connectToDatabase();
  const rawTimepiece: any = await Timepiece.findOne({ slug: slug.toLowerCase() })
    .populate("category", "name slug")
    .populate("subCategory", "name slug")
    .populate("watchCategory", "name slug")
    .lean();

  if (!rawTimepiece) return null;

  const healedImages = await healTimepieceDataUriImages(
    rawTimepiece._id,
    rawTimepiece.images
  );
  rawTimepiece.images = healedImages.map((img) => normalizeProductImageUrl(img));
  return JSON.parse(JSON.stringify(rawTimepiece));
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/timepiece/${encodeURIComponent(slug)}`;

  try {
    const timepiece = await getNormalizedTimepieceBySlug(slug);

    if (timepiece) {
      const brandLabel = String(
        timepiece.watchCategory?.name || timepiece.brand || ""
      ).trim();
      const modelLabel = String(timepiece.model || timepiece.name || "").trim();
      const displayName =
        brandLabel &&
        modelLabel &&
        !modelLabel.toLowerCase().startsWith(brandLabel.toLowerCase())
          ? `${brandLabel} ${modelLabel}`
          : String(timepiece.name || modelLabel || "Luxury Timepiece").trim();
      const refLabel = String(timepiece.reference || "").trim();

      const defaultTitle = `${displayName}${refLabel ? ` Ref. ${refLabel}` : ""} | Horologe Royale`;
      const title = timepiece.seo?.metaTitle?.trim() || defaultTitle;

      const formattedPrice =
        typeof timepiece.price === "number" && timepiece.price > 0
          ? formatINR(timepiece.price, false)
          : "Price on Request";
      const yearSpec = Array.isArray(timepiece.keySpecs)
        ? timepiece.keySpecs.find(
            (s: { label?: string; value?: string }) =>
              s?.label && /year|circa|production/i.test(s.label) && s?.value
          )?.value
        : "";
      const conditionLabel = String(timepiece.conditionBadge || "").trim();

      const defaultDescription = [
        formattedPrice,
        conditionLabel || null,
        yearSpec ? `Year ${String(yearSpec).trim()}` : null,
        "Certified pre-owned luxury timepiece available at Horologe Royale, Kala Ghoda, Mumbai.",
      ]
        .filter(Boolean)
        .join(" • ");

      const description =
        timepiece.seo?.metaDescription?.trim() || defaultDescription;

      const rawPrimary =
        timepiece.images && timepiece.images[0]
          ? normalizeProductImageUrl(timepiece.images[0])
          : "/logo.png";
      const normalizedImg = normalizeMediaUrl(rawPrimary, "/logo.png");
      const absoluteImageUrl = toAbsoluteHttpsUrl(
        normalizedImg && normalizedImg !== "/logo.png" ? normalizedImg : "/logo.png",
        siteUrl
      );

      const canonical = timepiece.seo?.canonicalUrl?.trim() || pageUrl;

      return {
        title,
        description,
        keywords: timepiece.seo?.keywords || [
          displayName,
          ...(refLabel ? [refLabel] : []),
          "luxury watches",
          "horologe royale",
          "certified pre-owned",
        ],
        alternates: {
          canonical,
        },
        openGraph: {
          type: "website",
          siteName: "Horologe Royale",
          url: pageUrl,
          title,
          description,
          images: [
            {
              url: absoluteImageUrl,
              width: 1200,
              height: 1200,
              alt: displayName,
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [absoluteImageUrl],
        },
      };
    }
  } catch (error) {
    console.error("Error generating metadata for slug:", slug, error);
  }

  // Benchmark fallback metadata
  const fallbackImage = `${siteUrl}/logo.png`;
  return {
    title: "Rolex Cosmograph Daytona | Horologe Royale",
    description:
      "Certified pre-owned luxury timepiece available at Horologe Royale, Kala Ghoda, Mumbai.",
    openGraph: {
      type: "website",
      siteName: "Horologe Royale",
      url: pageUrl,
      title: "Rolex Cosmograph Daytona | Horologe Royale",
      description:
        "Certified pre-owned luxury timepiece available at Horologe Royale, Kala Ghoda, Mumbai.",
      images: [
        {
          url: fallbackImage,
          width: 1200,
          height: 1200,
          alt: "Horologe Royale Timepiece",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Rolex Cosmograph Daytona | Horologe Royale",
      description:
        "Certified pre-owned luxury timepiece available at Horologe Royale, Kala Ghoda, Mumbai.",
      images: [fallbackImage],
    },
  };
}

export default async function DynamicTimepiecePage({ params }: PageProps) {
  const { slug } = await params;

  let product = null;
  try {
    product = await getNormalizedTimepieceBySlug(slug);
  } catch (error) {
    console.error("Error fetching timepiece for slug:", slug, error);
  }

  // If timepiece record exists in MongoDB, render with Dynamic components
  if (product) {
    return (
      <main className="min-h-screen bg-[#E7DDD2] text-black overflow-x-hidden flex flex-col">
        <Header />
        <div className="pt-20 md:pt-24 lg:pt-28 flex-1">
          <DynamicTimepieceOverview product={product} />
          <DynamicTimepieceSpecifications product={product} />
          <CustomerReviews
            timepieceId={product._id}
            timepieceSlug={product.slug}
            timepieceName={product.name}
          />
        </div>
        <Footer hideTopStrip />
      </main>
    );
  }

  // Benchmark fallback for product #1 or unknown slug
  return (
    <main className="min-h-screen bg-[#E7DDD2] text-black overflow-x-hidden flex flex-col">
      <Header />
      <div className="pt-20 md:pt-24 lg:pt-28 flex-1">
        <TimepieceOverview />
        <TimepieceSpecifications />
        <CustomerReviews timepieceSlug={slug} />
      </div>
      <Footer hideTopStrip />
    </main>
  );
}
