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

export const dynamic = "force-dynamic";
export const revalidate = 0;

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "https://horologeroyale.com")
    .trim()
    .replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

const getNormalizedTimepieceBySlug = cache(async (slug: string) => {
  await connectToDatabase();
  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    decodedSlug = slug;
  }
  const cleanSlug = decodedSlug.trim().toLowerCase();

  const rawTimepiece: any =
    (await Timepiece.findOne({ slug: cleanSlug })
      .populate("category", "name slug")
      .populate("subCategory", "name slug")
      .populate("watchCategory", "name slug")
      .lean()) ||
    (await Timepiece.findOne({
      slug: { $regex: new RegExp(`^${escapeRegex(cleanSlug)}$`, "i") },
    })
      .populate("category", "name slug")
      .populate("subCategory", "name slug")
      .populate("watchCategory", "name slug")
      .lean());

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

      const resolvedSlug = String(timepiece.slug || slug).trim();
      const hasWatchImage =
        Array.isArray(timepiece.images) &&
        Boolean(timepiece.images[0]) &&
        normalizeMediaUrl(timepiece.images[0], "/logo.png") !== "/logo.png";

      const ogImageUrl = hasWatchImage
        ? `${siteUrl}/api/og/timepiece/${encodeURIComponent(resolvedSlug)}`
        : `${siteUrl}/logo.png`;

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
              url: ogImageUrl,
              width: 1000,
              height: 1000,
              type: hasWatchImage ? "image/jpeg" : "image/png",
              alt: displayName,
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [ogImageUrl],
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
