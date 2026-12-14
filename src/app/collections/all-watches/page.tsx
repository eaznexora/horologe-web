import type { Metadata } from "next";
import CollectionsPage from "@/app/collections/page";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "All Watches | HOROLOGE ROYALE",
  description:
    "Browse the complete curated collection of new, pre-owned, and vintage luxury timepieces at Horologe Royale.",
};

interface AllWatchesPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AllWatchesCollectionPage({ searchParams }: AllWatchesPageProps) {
  const resolved = searchParams ? await searchParams : {};
  return (
    <CollectionsPage
      searchParams={Promise.resolve({
        ...resolved,
        category: "all-watches",
      })}
    />
  );
}
