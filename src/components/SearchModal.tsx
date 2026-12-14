"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  X,
  ArrowRight,
  Loader2,
  CornerDownLeft,
  Compass,
} from "lucide-react";
import type { SearchQueryResponse, SearchResultWatch } from "@/lib/searchTimepieces";
import { normalizeProductImageUrl } from "@/lib/imageUrl";

const DEFAULT_QUICK_TAGS = [
  "Rolex Daytona",
  "Audemars Piguet",
  "Patek Philippe",
  "Datejust",
  "GMT-Master II",
  "Under ₹15L",
];

export interface SearchModalProps {
  isOpen: boolean;
  isPinned: boolean;
  onPin: () => void;
  onClose: () => void;
  onRequestSourcing?: (searchQuery: string) => void;
  onDropdownMouseEnter?: () => void;
  onDropdownMouseLeave?: () => void;
}

function getAvailabilityBadgeClass(label: SearchResultWatch["availabilityLabel"]): string {
  if (label === "Sold") {
    return "bg-[#3E342B]/10 text-[#6B5D50] border border-[#3E342B]/15";
  }
  if (label === "Reserved") {
    return "bg-[#C5A059]/18 text-[#765733] border border-[#C5A059]/45";
  }
  return "bg-[#2A211B] text-[#F6F1EA] border border-[#2A211B]";
}

interface WatchRowProps {
  item: SearchResultWatch;
  isHighlighted: boolean;
  onSelect: () => void;
  onMouseEnter: () => void;
  itemRef?: (el: HTMLAnchorElement | null) => void;
}

function SearchWatchCard({
  item,
  isHighlighted,
  onSelect,
  onMouseEnter,
  itemRef,
}: WatchRowProps) {
  const thumbSrc = normalizeProductImageUrl(item.image);

  return (
    <Link
      ref={itemRef}
      href={item.href}
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`group flex items-center gap-3.5 p-2.5 sm:p-3 border transition-all duration-200 rounded-none ${
        isHighlighted
          ? "bg-[#EDE5DA] border-[#765733]/55 shadow-2xs"
          : "bg-[#FAF6F0]/75 border-[#3E342B]/12 hover:bg-[#EDE5DA]/80 hover:border-[#765733]/40"
      }`}
    >
      {/* Normalized Thumbnail */}
      <div className="w-14 h-16 sm:w-16 sm:h-[72px] shrink-0 bg-[#E7DDD2] border border-[#3E342B]/10 overflow-hidden">
        <img
          src={thumbSrc}
          alt={item.name}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.dataset.fallbackApplied) {
              target.dataset.fallbackApplied = "true";
              target.src = "/logo.png";
            }
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </div>

      {/* Details */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#765733] truncate">
            {item.brand}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {item.highlightBadge?.enabled && item.highlightBadge.text && (
              <span
                style={{
                  backgroundColor: item.highlightBadge.bgColor || "#765733",
                  color: item.highlightBadge.textColor || "#FFFFFF",
                }}
                className="text-[8.5px] uppercase tracking-[0.16em] font-semibold px-1.5 py-0.5 border border-black/10 rounded-none"
              >
                {item.highlightBadge.text}
              </span>
            )}
            <span
              className={`text-[9px] uppercase tracking-[0.16em] font-semibold px-2 py-0.5 shrink-0 ${getAvailabilityBadgeClass(
                item.availabilityLabel
              )}`}
            >
              {item.availabilityLabel}
            </span>
          </div>
        </div>

        <h4 className="font-serif text-sm sm:text-[15px] text-[#2A211B] font-medium leading-snug truncate group-hover:text-[#765733] transition-colors">
          {item.name}
        </h4>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[11px] text-[#6B5D50] truncate">
            {item.reference ? `Ref. ${item.reference}` : item.subtitle}
          </span>
          <span className="font-['Times_New_Roman',serif] text-[13px] sm:text-sm font-semibold text-[#2A211B] shrink-0">
            {item.formattedPrice}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function SearchModal({
  isOpen,
  isPinned,
  onPin,
  onClose,
  onRequestSourcing,
  onDropdownMouseEnter,
  onDropdownMouseLeave,
}: SearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [data, setData] = useState<SearchQueryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const desktopContainerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const checkViewport = () => setIsMobileViewport(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  // Completely lock background html/body scroll & Lenis smooth scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const win = window as unknown as {
      lenis?: { stop?: () => void; start?: () => void };
    };
    win.lenis?.stop?.();

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      win.lenis?.start?.();
    };
  }, [isOpen]);

  // Focus input when explicitly opened (pinned via click, Cmd+K, or mobile tap)
  useEffect(() => {
    if (!isOpen || !isPinned) return;
    const focusTimer = window.setTimeout(() => {
      if (isMobileViewport) {
        mobileInputRef.current?.focus();
      } else {
        desktopInputRef.current?.focus();
      }
    }, 60);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen, isPinned, isMobileViewport]);

  // Fetch results with debounce when query updates or modal opens
  useEffect(() => {
    if (!isOpen) return;

    const trimmed = query.trim();
    const delay = trimmed ? 140 : 0;

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=8`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json: SearchQueryResponse = await res.json();
          setData(json);
          setHighlightedIndex(-1);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          console.error("Search query failed:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [isOpen, query]);

  const activeItems: SearchResultWatch[] = !query.trim()
    ? data?.curated || []
    : data?.isFallback
      ? data?.fallbackResults || []
      : data?.results || [];

  const quickTags = data?.quickTags || DEFAULT_QUICK_TAGS;
  const hasDirectMatches = Boolean(
    query.trim() && data && !data.isFallback && data.results.length > 0
  );
  const showFallbackNotice = Boolean(query.trim() && data?.isFallback);

  const handleClose = useCallback(() => {
    setHighlightedIndex(-1);
    onClose();
  }, [onClose]);

  const handleQuickTagClick = (tag: string) => {
    onPin();
    setQuery(tag);
    setHighlightedIndex(-1);
    if (isMobileViewport) {
      mobileInputRef.current?.focus();
    } else {
      desktopInputRef.current?.focus();
    }
  };

  // Click outside desktop dropdown to close
  useEffect(() => {
    if (!isOpen || isMobileViewport) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        desktopContainerRef.current &&
        !desktopContainerRef.current.contains(target)
      ) {
        const triggerBtn = document.getElementById("hr-desktop-search-trigger");
        if (triggerBtn && triggerBtn.contains(target)) return;
        handleClose();
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [isOpen, isMobileViewport, handleClose]);

  // Keyboard navigation (ESC, Up/Down arrows, Enter)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
      return;
    }

    if (e.key === "ArrowDown") {
      if (activeItems.length === 0) return;
      e.preventDefault();
      const next = (highlightedIndex + 1) % activeItems.length;
      setHighlightedIndex(next);
      itemRefs.current[next]?.scrollIntoView({ block: "nearest" });
      return;
    }

    if (e.key === "ArrowUp") {
      if (activeItems.length === 0) return;
      e.preventDefault();
      const prev =
        highlightedIndex <= 0 ? activeItems.length - 1 : highlightedIndex - 1;
      setHighlightedIndex(prev);
      itemRefs.current[prev]?.scrollIntoView({ block: "nearest" });
      return;
    }

    if (e.key === "Enter") {
      if (highlightedIndex >= 0 && activeItems[highlightedIndex]) {
        e.preventDefault();
        const dest = activeItems[highlightedIndex].href;
        handleClose();
        router.push(dest);
      } else if (query.trim()) {
        e.preventDefault();
        const dest = `/collections?search=${encodeURIComponent(query.trim())}`;
        handleClose();
        router.push(dest);
      }
    }
  };

  const renderPanelBody = (isMobileLayout: boolean) => (
    <div className="flex flex-col flex-1 min-h-0 gap-3.5">
      {/* Quick-Tap Collector Tags */}
      <div className="shrink-0 flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#765733] mr-1">
          Curated Searches
        </span>
        {quickTags.map((tag) => {
          const isActive = query.trim().toLowerCase() === tag.toLowerCase();
          return (
            <button
              key={tag}
              type="button"
              onClick={() => handleQuickTagClick(tag)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border transition-colors cursor-pointer rounded-none ${
                isActive
                  ? "bg-[#2A211B] text-[#F6F1EA] border-[#2A211B]"
                  : "bg-[#EDE5DA]/85 text-[#3E342B] border-[#3E342B]/15 hover:border-[#C5A059] hover:text-[#765733]"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {/* Section Header + Status */}
      <div className="shrink-0 flex items-center justify-between border-b border-[#3E342B]/12 pb-2">
        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-semibold text-[#3E342B] flex items-center gap-2">
          {isLoading ? (
            <Loader2 size={12} className="animate-spin text-[#765733]" />
          ) : (
            <Compass size={12} className="text-[#765733]" />
          )}
          {showFallbackNotice
            ? "Showing closest curated timepieces"
            : hasDirectMatches
              ? `Matching Timepieces (${data?.totalMatches || activeItems.length})`
              : "Curated From The Vault"}
        </span>

        {!isMobileLayout && activeItems.length > 0 && (
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#765733]">
            <span>Navigate</span>
            <kbd className="px-1.5 py-0.5 bg-[#EDE5DA] border border-[#3E342B]/15 text-[#2A211B] font-sans text-[10px]">
              ↑↓
            </kbd>
            <CornerDownLeft size={11} />
          </span>
        )}
      </div>

      {/* Never-Empty Scrollable Results Grid / List */}
      <div
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1"
      >
        {isLoading && activeItems.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-2">
            {[...Array(4)].map((_, idx) => (
              <div
                key={idx}
                className="h-[88px] bg-[#EDE5DA]/60 border border-[#3E342B]/10 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            className={
              isMobileLayout
                ? "grid grid-cols-1 gap-2.5"
                : "grid grid-cols-1 md:grid-cols-2 gap-3"
            }
          >
            {activeItems.map((item, idx) => (
              <SearchWatchCard
                key={item.id}
                item={item}
                isHighlighted={highlightedIndex === idx}
                onSelect={handleClose}
                onMouseEnter={() => setHighlightedIndex(idx)}
                itemRef={(el) => {
                  itemRefs.current[idx] = el;
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pinned Footer Actions */}
      <div className="shrink-0 pt-3 border-t border-[#3E342B]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {hasDirectMatches ? (
          <Link
            href={`/collections?search=${encodeURIComponent(query.trim())}`}
            onClick={handleClose}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-semibold text-[#2A211B] hover:text-[#765733] transition-colors group"
          >
            <span>View All Results in Collection</span>
            <ArrowRight
              size={14}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        ) : (
          <Link
            href="/collections"
            onClick={handleClose}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-semibold text-[#2A211B] hover:text-[#765733] transition-colors group"
          >
            <span>Explore Full Vault Collection</span>
            <ArrowRight
              size={14}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        )}

        {onRequestSourcing ? (
          <button
            type="button"
            onClick={() => {
              const currentQuery = query.trim();
              handleClose();
              onRequestSourcing(currentQuery);
            }}
            className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.06em] text-[#765733] hover:text-[#2A211B] transition-colors group cursor-pointer text-left"
          >
            <span>Can&apos;t find a specific reference?</span>
            <span className="font-semibold underline underline-offset-4">
              Request Private Sourcing
            </span>
            <ArrowRight
              size={12}
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </button>
        ) : (
          <Link
            href="/concierge"
            onClick={handleClose}
            className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.06em] text-[#765733] hover:text-[#2A211B] transition-colors group"
          >
            <span>Can&apos;t find a specific reference?</span>
            <span className="font-semibold underline underline-offset-4">
              Request Private Sourcing
            </span>
            <ArrowRight
              size={12}
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && !isMobileViewport && (
        <motion.div
          key="desktop-search-dropdown"
          initial={{ opacity: 0, y: -10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.99 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          className="fixed inset-x-0 top-[88px] lg:top-[104px] z-[60] px-6 pointer-events-none"
        >
          <div
            ref={desktopContainerRef}
            data-lenis-prevent
            onMouseEnter={onDropdownMouseEnter}
            onMouseLeave={onDropdownMouseLeave}
            className="pointer-events-auto max-w-4xl mx-auto max-h-[calc(100vh-110px)] lg:max-h-[calc(100vh-124px)] flex flex-col overflow-hidden bg-[#F6F1EA]/98 backdrop-blur-xl border border-[#3E342B]/15 shadow-[0_24px_64px_rgba(42,33,27,0.18)] rounded-none p-5 lg:p-6"
          >
            {/* Search Input Strip */}
            <div className="shrink-0 relative flex items-center border-b border-[#3E342B]/20 pb-3 mb-4 focus-within:border-[#C5A059] transition-colors">
              <Search size={18} className="text-[#765733] shrink-0 mr-3" />
              <form
                role="search"
                onSubmit={(e) => e.preventDefault()}
                className="flex-1 flex items-center min-w-0"
              >
                <input
                  ref={desktopInputRef}
                  type="search"
                  name="q"
                  id="horologe-vault-search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  value={query}
                  onFocus={onPin}
                  onChange={(e) => {
                    onPin();
                    setQuery(e.target.value);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search by maison, model, reference (e.g. 116500LN), dial or material..."
                  aria-label="Search Horologe Royale timepieces"
                  className="w-full bg-transparent text-[#2A211B] placeholder:text-[#8E7F71] text-sm lg:text-[15px] outline-none font-sans [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                />

                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      onPin();
                      setQuery("");
                      desktopInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="p-1.5 text-[#765733] hover:text-[#2A211B] transition-colors cursor-pointer mr-1 shrink-0"
                  >
                    <X size={15} />
                  </button>
                )}
              </form>

              <span className="hidden lg:inline-flex items-center px-2 py-0.5 bg-[#EDE5DA] border border-[#3E342B]/15 text-[10px] uppercase tracking-wider text-[#6B5D50] mr-2 shrink-0">
                ESC
              </span>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close search"
                className="p-1 text-[#3E342B] hover:text-[#765733] transition-colors cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {renderPanelBody(false)}
          </div>
        </motion.div>
      )}

      {isOpen && isMobileViewport && (
        <motion.div
          key="mobile-search-drawer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70]"
        >
          {/* Backdrop */}
          <div
            onClick={handleClose}
            className="absolute inset-0 bg-[#2A211B]/55 backdrop-blur-xs"
          />

          {/* Top Slide-Down Drawer Surface */}
          <motion.div
            data-lenis-prevent
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="relative w-full max-h-[88vh] bg-[#F6F1EA] border-b border-[#3E342B]/20 shadow-2xl flex flex-col overflow-hidden rounded-none"
          >
            {/* Sticky Search Input Bar */}
            <div className="shrink-0 sticky top-0 z-10 bg-[#F6F1EA] border-b border-[#3E342B]/15 px-4 py-3.5 flex items-center gap-2.5">
              <Search size={18} className="text-[#765733] shrink-0" />
              <form
                role="search"
                onSubmit={(e) => e.preventDefault()}
                className="flex-1 flex items-center min-w-0"
              >
                <input
                  ref={mobileInputRef}
                  type="search"
                  name="q"
                  id="horologe-vault-search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search maison, model, or reference..."
                  aria-label="Search Horologe Royale timepieces"
                  className="w-full bg-transparent text-[#2A211B] placeholder:text-[#8E7F71] text-sm outline-none font-sans [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      mobileInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="p-1.5 text-[#765733] hover:text-[#2A211B] cursor-pointer shrink-0"
                  >
                    <X size={16} />
                  </button>
                )}
              </form>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close search drawer"
                className="p-1.5 bg-[#EDE5DA] border border-[#3E342B]/15 text-[#2A211B] cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body Container with Flex-Scrollable Results */}
            <div className="px-4 py-4 flex-1 min-h-0 flex flex-col">
              {renderPanelBody(true)}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
