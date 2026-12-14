"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { normalizeProductImageUrl } from "@/lib/imageUrl";

export type { Product };

export interface WatchCategoryItem {
  _id: string;
  name: string;
  slug: string;
  rank: number;
  status: string;
}

const DEFAULT_WATCH_CATEGORIES: WatchCategoryItem[] = [
  { _id: "def-1", name: "ROLEX", slug: "rolex", rank: 1, status: "active" },
  { _id: "def-2", name: "AUDEMARS PIGUET", slug: "audemars-piguet", rank: 2, status: "active" },
  { _id: "def-3", name: "PATEK PHILIPPE", slug: "patek-philippe", rank: 3, status: "active" },
  { _id: "def-4", name: "CARTIER", slug: "cartier", rank: 4, status: "active" },
  { _id: "def-5", name: "FRANCK MULLER", slug: "franck-muller", rank: 5, status: "active" },
  { _id: "def-6", name: "OMEGA", slug: "omega", rank: 6, status: "active" },
  { _id: "def-7", name: "BVLGARI", slug: "bvlgari", rank: 7, status: "active" },
  { _id: "def-8", name: "BREITLING", slug: "breitling", rank: 8, status: "active" },
];

const sortOptions = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "most-rare", label: "Most Rare" },
];

interface ProductGridProps {
  initialProducts?: Product[];
  initialTotalCount?: number;
  initialHasMore?: boolean;
  defaultCategory?: string;
}

export default function ProductGrid({
  initialProducts,
  initialTotalCount = 0,
  initialHasMore = false,
  defaultCategory,
}: ProductGridProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") || defaultCategory || null;
  const subParam = searchParams.get("sub");
  const searchParam = searchParams.get("search") || searchParams.get("q");
  const catalogRef = useRef<HTMLElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(false);

  // Core Products & Pagination State
  const [products, setProducts] = useState<Product[]>(() =>
    (initialProducts || []).map((p) => ({
      ...p,
      image: normalizeProductImageUrl(p.image),
    }))
  );
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount);
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore);
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(initialProducts === undefined);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Filters & Dropdowns State
  const [watchCategories, setWatchCategories] =
    useState<WatchCategoryItem[]>(DEFAULT_WATCH_CATEGORIES);
  const [categoriesTree, setCategoriesTree] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState("ALL");
  const [sortBy, setSortBy] = useState("Newest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Auto-scroll directly to #collections-catalog when category, sub, or search query params are present
  useEffect(() => {
    if (categoryParam || subParam || searchParam) {
      const scrollTimer = setTimeout(() => {
        const el = document.getElementById("collections-catalog") || catalogRef.current;
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
      return () => clearTimeout(scrollTimer);
    }
  }, [categoryParam, subParam, searchParam]);

  // Load Categories metadata for Filter Pills and active collection labels in background
  useEffect(() => {
    let isMounted = true;

    async function loadMetadata() {
      try {
        const [watchCatRes, catRes] = await Promise.all([
          fetch("/api/watch-categories"),
          fetch("/api/categories"),
        ]);

        if (watchCatRes.ok) {
          const watchData = await watchCatRes.json();
          if (
            watchData.success &&
            Array.isArray(watchData.categories) &&
            watchData.categories.length > 0 &&
            isMounted
          ) {
            setWatchCategories(watchData.categories);
          }
        }

        if (catRes.ok) {
          const catData = await catRes.json();
          if (catData.success && Array.isArray(catData.categories) && isMounted) {
            setCategoriesTree(catData.categories);
          }
        }
      } catch (err) {
        console.error("Failed to load catalog filter metadata", err);
      }
    }

    loadMetadata();

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Page 1 when user changes Filter Pill, Sort, or when URL Category changes
  useEffect(() => {
    // Skip re-fetching on initial mount if server already provided initialProducts for this URL
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      if (initialProducts !== undefined) {
        return;
      }
    }

    let isCancelled = false;

    async function fetchFiltered() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("page", "1");
        params.set("limit", "12");
        if (categoryParam) params.set("category", categoryParam);
        if (subParam) params.set("sub", subParam);
        if (searchParam) params.set("search", searchParam);
        if (selectedBrand && selectedBrand !== "ALL" && selectedBrand !== "all") {
          params.set("brand", selectedBrand);
        }
        if (sortBy === "Price: Low to High") params.set("sort", "price-asc");
        else if (sortBy === "Price: High to Low") params.set("sort", "price-desc");
        else if (sortBy === "Most Rare") params.set("sort", "most-rare");
        else params.set("sort", "newest");

        const res = await fetch(`/api/products?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to fetch products");
        const data = await res.json();

        const incoming = Array.isArray(data.products)
          ? data.products
          : Array.isArray(data.items)
          ? data.items
          : [];

        if (!isCancelled && data.success) {
          const normalizedIncoming = incoming.map((p: Product) => ({
            ...p,
            image: normalizeProductImageUrl(p.image),
          }));
          setProducts(normalizedIncoming);
          setTotalCount(data.totalCount || data.total || 0);
          setHasMore(data.hasMore ?? (data.nextPage !== null && data.nextPage !== undefined));
          setPage(1);
        }
      } catch (err) {
        console.error("Failed to fetch products on filter change", err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchFiltered();

    return () => {
      isCancelled = true;
    };
  }, [categoryParam, subParam, searchParam, selectedBrand, sortBy, initialProducts]);

  // Load more timepieces on scroll (Infinite Scroll pagination)
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || isLoading) return;
    setIsLoadingMore(true);

    try {
      const nextPage = page + 1;
      const params = new URLSearchParams();
      params.set("page", String(nextPage));
      params.set("limit", "12");
      if (categoryParam) params.set("category", categoryParam);
      if (subParam) params.set("sub", subParam);
      if (searchParam) params.set("search", searchParam);
      if (selectedBrand && selectedBrand !== "ALL" && selectedBrand !== "all") {
        params.set("brand", selectedBrand);
      }
      if (sortBy === "Price: Low to High") params.set("sort", "price-asc");
      else if (sortBy === "Price: High to Low") params.set("sort", "price-desc");
      else if (sortBy === "Most Rare") params.set("sort", "most-rare");
      else params.set("sort", "newest");

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load more timepieces");
      const data = await res.json();

      const incoming = Array.isArray(data.products)
        ? data.products
        : Array.isArray(data.items)
        ? data.items
        : [];

      if (data.success && incoming.length > 0) {
        const normalizedIncoming = incoming.map((p: Product) => ({
          ...p,
          image: normalizeProductImageUrl(p.image),
        }));
        setProducts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueNew = normalizedIncoming.filter((p: Product) => !existingIds.has(p.id));
          return [...prev, ...uniqueNew];
        });
        setPage(nextPage);
        setHasMore(data.hasMore ?? (data.nextPage !== null && data.nextPage !== undefined));
        setTotalCount(data.totalCount || data.total || 0);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error("Failed to load more timepieces on scroll", err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [page, hasMore, isLoadingMore, isLoading, categoryParam, subParam, searchParam, selectedBrand, sortBy]);

  // Sentinel IntersectionObserver for infinite scrolling
  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "800px" }
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoading, isLoadingMore, loadMore]);

  // Compute active collection label from Category Tree / formatted slug
  const activeCollectionLabel = useMemo(() => {
    if (!categoryParam && !subParam) return null;

    let catName = "";
    let subName = "";

    if (categoryParam && categoryParam !== "all") {
      const parent = categoriesTree.find(
        (c) => c.slug?.toLowerCase() === categoryParam.toLowerCase()
      );
      if (parent) {
        catName = parent.name;
        if (subParam) {
          const sub = (parent.subcategories || []).find(
            (s: any) => s.slug?.toLowerCase() === subParam.toLowerCase()
          );
          if (sub) {
            subName = sub.name;
          }
        }
      } else {
        catName = categoryParam
          .replace(/-/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase());
      }
    }

    if (subParam && !subName) {
      for (const cat of categoriesTree) {
        const sub = (cat.subcategories || []).find(
          (s: any) => s.slug?.toLowerCase() === subParam.toLowerCase()
        );
        if (sub) {
          subName = sub.name;
          if (!catName) catName = cat.name;
          break;
        }
      }
      if (!subName) {
        if (subParam.toLowerCase() === "mens-collection") {
          subName = "Men's Collection";
        } else if (subParam.toLowerCase() === "womens-collection") {
          subName = "Women's Collection";
        } else {
          subName = subParam
            .replace(/-/g, " ")
            .replace(/\b\w/g, (l) => l.toUpperCase());
        }
      }
    }

    if (catName && subName) {
      return `${catName.toUpperCase()} — ${subName.toUpperCase()}`;
    }
    if (catName) {
      return catName.toUpperCase();
    }
    if (subName) {
      return subName.toUpperCase();
    }
    if (searchParam) {
      return `SEARCH: ${searchParam.toUpperCase()}`;
    }
    return null;
  }, [categoryParam, subParam, searchParam, categoriesTree]);

  const handleClearCollection = () => {
    setSelectedBrand("ALL");
    router.push("/collections", { scroll: false });
  };

  // Close custom desktop dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Lock body scroll when mobile filter drawer is open
  useEffect(() => {
    if (isMobileFilterOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileFilterOpen]);

  // Dynamic filter buttons: First button is always ALL, remaining are active watch categories
  const categoryButtons = [
    { id: "all", name: "ALL", slug: "all" },
    ...watchCategories
      .filter((c) => c.status !== "inactive")
      .map((c) => ({
        id: c._id,
        name: c.name.toUpperCase(),
        slug: c.slug,
      })),
  ];

  return (
    <section
      id="collections-catalog"
      ref={catalogRef}
      className="w-full bg-[#E7DDD2] scroll-mt-28 sm:scroll-mt-32"
      style={{ scrollMarginTop: "100px" }}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 pb-8 sm:pb-12">
        {/* 1. FILTER & SORT HEADER BAR */}

        {/* Desktop View (hidden md:flex) */}
        <div className="hidden md:flex justify-between items-center mb-8 gap-4">
          {/* Left: Brand Filter Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {categoryButtons.map((cat) => {
              const isActive = selectedBrand === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedBrand(cat.name);
                  }}
                  className={`px-6 py-2 text-xs uppercase tracking-widest font-medium transition-all duration-200 cursor-pointer border rounded-none ${
                    isActive
                      ? "bg-[#5C4529] text-[#EFE8DD] border-[#5C4529] shadow-xs"
                      : "bg-[#DFD4C7] text-[#3A332C] border-transparent hover:bg-[#D5C9BB]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Right: Active Collection Label & Custom Dropdown Sort Filter */}
          <div className="flex items-center gap-3 shrink-0">
            {activeCollectionLabel && (
              <div className="flex items-center h-10 bg-[#EFE8DD] border border-[#5C4529]/35 rounded-none shadow-2xs">
                <span className="text-xs tracking-[0.2em] uppercase font-medium text-[#2C241E] px-3.5">
                  {activeCollectionLabel}
                </span>
                <span className="w-px h-4 bg-[#5C4529]/30" />
                <button
                  type="button"
                  onClick={handleClearCollection}
                  className="h-full px-3 text-[11px] uppercase tracking-wider text-[#5C4529] hover:text-[#2C241E] hover:bg-[#5C4529]/10 transition-colors cursor-pointer select-none font-semibold flex items-center gap-1 rounded-none"
                  title="Clear collection filter"
                >
                  <span>CLEAR</span>
                  <span className="text-sm font-light leading-none">&times;</span>
                </button>
              </div>
            )}

            <div className="relative" ref={sortRef}>
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="flex items-center gap-2 px-5 h-10 text-xs uppercase tracking-wider text-[#3A332C] bg-[#EFE8DD] border border-[#5C4529]/35 hover:bg-[#E5DCCF] transition-colors cursor-pointer rounded-none"
              >
                <span>{sortBy}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 text-[#5C4529] ${
                    isSortOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isSortOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-48 bg-[#EFE8DD] border border-[#5C4529]/35 shadow-md z-20 rounded-none">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.label);
                        setIsSortOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs uppercase tracking-wider hover:bg-[#E5DCCF] transition-colors cursor-pointer rounded-none ${
                        sortBy === opt.label
                          ? "text-[#5C4529] font-semibold bg-[#5C4529]/10"
                          : "text-[#3A332C]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile View: Active Collection & Filter Pill Button */}
        <div className="flex flex-col md:hidden mb-6 gap-2">
          {activeCollectionLabel && (
            <div className="flex items-center justify-between h-10 px-3.5 bg-[#EFE8DD] border border-[#5C4529]/35 rounded-none shadow-2xs">
              <span className="text-[11px] tracking-[0.2em] uppercase font-medium text-[#2C241E] truncate max-w-[70%]">
                {activeCollectionLabel}
              </span>
              <div className="flex items-center gap-2">
                <span className="w-px h-3.5 bg-[#5C4529]/30" />
                <button
                  type="button"
                  onClick={handleClearCollection}
                  className="text-[10px] uppercase tracking-wider text-[#5C4529] hover:text-[#2C241E] font-semibold cursor-pointer select-none rounded-none py-1 px-1.5 transition-colors"
                >
                  CLEAR &times;
                </button>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(true)}
            className="w-full flex items-center justify-between px-4 py-3 bg-[#DFD4C7] text-[#3A332C] text-xs uppercase tracking-widest font-medium cursor-pointer rounded-none"
          >
            <div className="flex items-center gap-2">
              <span className="text-[#8A7968]">Filters:</span>
              <span className="text-[#3A332C] font-semibold">{selectedBrand}</span>
              <span className="text-[#8A7968]">|</span>
              <span className="text-[#5C4529] font-medium">{sortBy}</span>
            </div>
            <ChevronDown size={14} />
          </button>
        </div>

        {/* Mobile Full-Screen Filter Drawer Modal */}
        {isMobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 md:hidden animate-in fade-in duration-200">
            <div
              className="fixed inset-0"
              onClick={() => setIsMobileFilterOpen(false)}
            />
            <div className="relative w-full bg-[#E7DDD2] border-t border-[#CDC1B4] max-h-[85vh] overflow-y-auto flex flex-col p-6 shadow-2xl z-10 animate-in slide-in-from-bottom duration-300 rounded-none">
              <div className="flex items-center justify-between pb-4 border-b border-[#CDC1B4] mb-6">
                <h3 className="font-serif text-lg tracking-wider uppercase text-[#3A332C]">
                  Filter &amp; Sort
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="text-[#6D5333] hover:text-[#594226] p-1 cursor-pointer rounded-none"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Categories Section */}
              <div className="mb-6">
                <h4 className="text-xs uppercase tracking-widest text-[#7A6C5E] font-semibold mb-3">
                  Watch Brands
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {categoryButtons.map((cat) => {
                    const isActive = selectedBrand === cat.name;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedBrand(cat.name);
                        }}
                        className={`py-2.5 px-3 text-xs uppercase tracking-wider text-center font-medium transition-colors cursor-pointer border rounded-none ${
                          isActive
                            ? "bg-[#5C4529] text-[#EFE8DD] border-[#5C4529]"
                            : "bg-[#DFD4C7] text-[#3A332C] border-transparent hover:bg-[#D5C9BB]"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sort By Section */}
              <div className="mb-8">
                <h4 className="text-xs uppercase tracking-widest text-[#7A6C5E] font-semibold mb-3">
                  Sort Order
                </h4>
                <div className="space-y-1.5">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.label);
                      }}
                      className={`w-full text-left py-2.5 px-4 text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-between rounded-none ${
                        sortBy === opt.label
                          ? "bg-[#5C4529] text-[#EFE8DD] font-semibold"
                          : "bg-[#DFD4C7] text-[#3A332C] hover:bg-[#D5C9BB]"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {sortBy === opt.label && <span className="text-sm">&bull;</span>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2 mt-auto border-t border-[#CDC1B4]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBrand("ALL");
                    setSortBy("Newest");
                    setIsMobileFilterOpen(false);
                    handleClearCollection();
                  }}
                  className="w-1/3 py-3 border border-[#BFAFA0] text-[#3A332C] text-xs font-medium uppercase tracking-wider hover:bg-black/5 transition-colors cursor-pointer rounded-none"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="w-2/3 py-3 bg-[#5C4529] hover:bg-[#47341D] text-[#EFE8DD] text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer shadow-sm rounded-none"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCT CARDS GRID OR SKELETON PLACEHOLDERS */}
        {isLoading ? (
          /* 8 Sharp Rounded-None Warm-Sand Skeleton Cards */
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6 lg:gap-8">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={`catalog-skeleton-${idx}`}
                className="flex flex-col bg-[#E7DDD2] h-full rounded-none overflow-hidden animate-pulse"
              >
                <div className="relative w-full aspect-[4/5] bg-[#EFE8DD] border border-[#5C4529]/15 rounded-none flex items-center justify-center">
                  <div className="w-12 h-12 rounded-none bg-[#E7DDD2]/70 border border-[#5C4529]/10" />
                </div>
                <div className="pt-3.5 pb-2 px-1 space-y-2">
                  <div className="h-4 w-3/4 bg-[#EFE8DD] rounded-none" />
                  <div className="h-3 w-1/2 bg-[#EFE8DD]/70 rounded-none" />
                  <div className="h-7 w-full bg-[#EFE8DD]/50 border border-[#5C4529]/10 rounded-none md:hidden" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          /* Strictly Gated Empty State: Only visible when NOT loading and products is truly empty */
          <div className="col-span-full py-16 text-center">
            <p className="font-serif text-lg text-[#2C241E] mb-2">
              No timepieces currently cataloged
              {activeCollectionLabel
                ? ` under ${activeCollectionLabel}`
                : selectedBrand !== "ALL"
                ? ` under ${selectedBrand}`
                : ""}
            </p>
            <p className="text-xs text-[#7A6C5E] mb-6">
              Our curators are sourcing and verifying references daily.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedBrand("ALL");
                handleClearCollection();
              }}
              className="bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-6 py-2 text-xs tracking-widest uppercase font-medium cursor-pointer transition-colors rounded-none"
            >
              View All Watches
            </button>
          </div>
        ) : (
          /* Live Watch Cards Grid */
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6 lg:gap-8">
            {products.map((product, index) => {
              const isAboveFold = index < 4;
              return (
                <Link
                  key={product.id}
                  href={product.href && product.href !== "#" ? product.href : "/timepiece"}
                  className="group flex flex-col bg-[#E7DDD2] h-full cursor-pointer animate-in fade-in duration-300"
                >
                  {/* Watch Image & Desktop Hover Overlay */}
                  <div className="relative w-full aspect-[4/5] overflow-hidden bg-[#D8CCC0]/40 shadow-sm group-hover:shadow-md transition-shadow duration-500">
                    <img
                      src={product.image || "/logo.png"}
                      alt={product.name}
                      loading={isAboveFold ? "eager" : "lazy"}
                      fetchPriority={isAboveFold ? "high" : "auto"}
                      decoding={isAboveFold ? "sync" : "async"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallbackApplied) {
                          target.dataset.fallbackApplied = "true";
                          target.src = "/logo.png";
                        }
                      }}
                    />

                    {/* Top-Left Corner Badges (Custom Highlight + Acquired Stack) */}
                    {((product.highlightBadge?.enabled && product.highlightBadge.text) ||
                      product.status === "sold") && (
                      <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5 pointer-events-none">
                        {product.highlightBadge?.enabled && product.highlightBadge.text && (
                          <span
                            style={{
                              backgroundColor: product.highlightBadge.bgColor || "#765733",
                              color: product.highlightBadge.textColor || "#FFFFFF",
                            }}
                            className="text-[10px] tracking-[0.2em] uppercase font-medium px-2.5 py-1 border border-black/15 shadow-xs rounded-none"
                          >
                            {product.highlightBadge.text}
                          </span>
                        )}
                        {product.status === "sold" && (
                          <span className="bg-[#2C241E]/95 text-[#EFE8DD] text-[10px] tracking-[0.2em] uppercase font-medium px-2.5 py-1 border border-[#5C4529]/50 shadow-xs rounded-none">
                            ACQUIRED
                          </span>
                        )}
                      </div>
                    )}

                    {/* Desktop Dark Gradient Hover Overlay — Visible only on md+ on hover */}
                    <div className="hidden md:flex absolute inset-0 flex-col justify-end p-5 lg:p-6 z-10 pointer-events-none bg-gradient-to-t from-black/95 via-black/70 to-transparent opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-500 ease-out">
                      <h3 className="font-serif text-white text-[20px] lg:text-[23px] xl:text-[24px] leading-[1.15] mb-2 font-normal">
                        {product.name}
                      </h3>
                      <p className="font-sans text-[#D5CEC5] text-[11px] lg:text-[12px] xl:text-[13px] leading-snug mb-4 max-w-[280px]">
                        {product.description}
                      </p>
                      <div className="w-full border border-white/80 hover:border-white bg-black/40 hover:bg-white hover:text-black text-white text-[11px] lg:text-[12px] tracking-[0.16em] uppercase font-medium py-2.5 px-4 flex items-center justify-center gap-2 transition-colors duration-300 rounded-none">
                        <span>VIEW TIMEPIECE &rarr;</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Details Container — COMPLETELY HIDDEN ON DESKTOP (md:!hidden), VISIBLE ONLY ON MOBILE */}
                  <div className="flex flex-col md:!hidden pt-3.5 pb-2 px-1 justify-between flex-grow bg-[#E7DDD2]">
                    <div>
                      <h3 className="font-serif text-[17px] sm:text-[18px] text-[#6D5438] leading-[1.15] mb-1.5">
                        {product.name}
                      </h3>
                      <p className="font-sans text-[11px] sm:text-[12px] text-[#827466] leading-snug mb-3">
                        {product.description}
                      </p>
                    </div>

                    {/* Mobile Button */}
                    <div className="w-full border border-[#9D856D] bg-[#E7DDD2] text-[#6D5438] text-[11px] sm:text-[12px] tracking-[0.14em] uppercase font-medium py-2 px-2 flex items-center justify-center gap-1.5 active:bg-[#6D5438] active:text-white transition-colors rounded-none">
                      <span>VIEW TIMEPIECE &rarr;</span>
                    </div>
                  </div>
                </Link>
              );
            })}

            {/* Pinterest-style Skeleton Watch Cards during scroll pagination */}
            {isLoadingMore && (
              <>
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={`scroll-skeleton-${idx}`}
                    className="flex flex-col bg-[#E7DDD2] h-full rounded-none overflow-hidden animate-pulse animate-in fade-in duration-300"
                  >
                    <div className="relative w-full aspect-[4/5] bg-[#EFE8DD] border border-[#5C4529]/15 rounded-none flex items-center justify-center">
                      <div className="w-12 h-12 rounded-none bg-[#E7DDD2]/70 border border-[#5C4529]/10" />
                    </div>
                    <div className="pt-3.5 pb-2 px-1 space-y-2">
                      <div className="h-4 w-3/4 bg-[#EFE8DD] rounded-none" />
                      <div className="h-3 w-1/2 bg-[#EFE8DD]/70 rounded-none" />
                      <div className="h-7 w-full bg-[#EFE8DD]/50 border border-[#5C4529]/10 rounded-none md:hidden" />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Luxury Fallback Load More Button */}
        {hasMore && !isLoading && (
          <div className="flex justify-center mt-10 mb-6">
            <button
              type="button"
              onClick={() => loadMore()}
              disabled={isLoadingMore}
              className="px-8 py-3.5 bg-[#5C4529] hover:bg-[#47341D] text-[#EFE8DD] text-xs uppercase tracking-[0.2em] font-medium transition-colors cursor-pointer border border-[#5C4529] rounded-none shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 select-none"
            >
              {isLoadingMore ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-[#EFE8DD] border-t-transparent animate-spin rounded-full" />
                  <span>CURATING TIMEPIECES...</span>
                </>
              ) : (
                <span>LOAD MORE TIMEPIECES</span>
              )}
            </button>
          </div>
        )}

        {/* 3. INFINITE SCROLL SENTINEL & FOOTER STATUS */}
        <div ref={sentinelRef} className="h-6 w-full pointer-events-none" />

        {/* Dynamic Item Counter & End of Catalog Marker */}
        {!isLoading && products.length > 0 && (
          <div className="mt-8 pt-4 flex flex-col items-center justify-center gap-2">
            <span className="text-xs font-serif uppercase tracking-[0.18em] text-[#7A6C5E]">
              Showing{" "}
              <span className="font-semibold text-[#2C241E] font-sans">
                {products.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#2C241E] font-sans">
                {totalCount > 0 ? totalCount : products.length}
              </span>{" "}
              timepieces
            </span>
            {!hasMore && (
              <div className="flex items-center gap-2.5 mt-1.5">
                <span className="w-8 h-px bg-[#5C4529]/30" />
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#8C7A6B] font-mono">
                  End of Curated Vault
                </span>
                <span className="w-8 h-px bg-[#5C4529]/30" />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
