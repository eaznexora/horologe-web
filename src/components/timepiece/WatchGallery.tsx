"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { normalizeProductImageUrl } from "@/lib/imageUrl";
import type { HighlightBadgeConfig } from "@/lib/highlightBadge";

export interface WatchGalleryProps {
  images: string[];
  watchName: string;
  status?: "active" | "draft" | "sold";
  highlightBadge?: HighlightBadgeConfig;
  tagline?: string;
  onShare?: () => void;
  copied?: boolean;
}

export default function WatchGallery({
  images: rawImages,
  watchName,
  status,
  highlightBadge,
}: WatchGalleryProps) {
  // Filter out falsy/empty values; normalize paths; drop /logo.png placeholders if real images exist; cap at 6
  const cleanImages = (rawImages || []).filter(Boolean).map(normalizeProductImageUrl);
  const realImages = cleanImages.filter((img) => img !== "/logo.png");
  const images = (realImages.length > 0 ? realImages : cleanImages.length > 0 ? cleanImages : ["/logo.png"]).slice(0, 6);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Manual thumbnail click
  const handleSelectImage = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  // Silent 4000ms auto-slide crossfade
  useEffect(() => {
    if (images.length <= 1 || isHovered) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % images.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [images.length, isHovered]);

  // Touch swipe handling on mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsHovered(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = touchStartX.current - e.changedTouches[0].clientX;
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      } else {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    setTimeout(() => setIsHovered(false), 2000);
  };

  return (
    <div
      className="w-full flex flex-col-reverse sm:flex-row items-start gap-3 select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 1. COMPACT VERTICAL THUMBNAIL COLUMN (Left on sm+, Horizontal on < sm) */}
      {images.length > 1 && (
        <div
          className="flex flex-row sm:flex-col gap-2 w-full sm:w-14 lg:w-16 shrink-0 overflow-x-auto sm:overflow-y-auto max-h-[580px] py-1 sm:py-0"
          style={{ scrollbarWidth: "none" }}
        >
          {images.map((imgSrc, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`thumb-${idx}`}
                type="button"
                onClick={() => handleSelectImage(idx)}
                aria-label={`View perspective ${idx + 1}`}
                className={`relative w-14 h-14 lg:w-16 lg:h-16 shrink-0 overflow-hidden transition-all duration-200 cursor-pointer rounded-none bg-[#EFE8DD] ${
                  isActive
                    ? "border-2 border-[#5C4529] shadow-sm ring-1 ring-[#5C4529]/30"
                    : "border border-[#5C4529]/25 hover:border-[#5C4529]/60 opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={imgSrc}
                  alt={`${watchName} thumbnail ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover rounded-none"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.dataset.fallbackApplied) {
                      target.dataset.fallbackApplied = "true";
                      target.src = "/logo.png";
                    }
                  }}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* 2. MAIN GALLERY STAGE (Explicit flex-1 min-w-0 w-full aspect-[4/5], Zero Clutter) */}
      <div
        className="relative flex-1 min-w-0 w-full aspect-[4/5] bg-[#EFE8DD] border border-[#5C4529]/15 rounded-none overflow-hidden shadow-sm"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Silent 4000ms Crossfade Image Slides */}
        <div className="relative w-full h-full overflow-hidden">
          {images.map((src, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={`slide-${idx}`}
                className={`absolute inset-0 p-0 flex items-center justify-center transition-opacity duration-700 ease-out ${
                  isActive
                    ? "opacity-100 pointer-events-auto z-10"
                    : "opacity-0 pointer-events-none z-0"
                }`}
              >
                <img
                  src={src}
                  alt={`${watchName} - View ${idx + 1}`}
                  loading={idx === 0 ? "eager" : "lazy"}
                  fetchPriority={idx === 0 ? "high" : "auto"}
                  decoding="async"
                  className="w-full h-full object-cover select-none"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.dataset.fallbackApplied) {
                      target.dataset.fallbackApplied = "true";
                      target.src = "/logo.png";
                    }
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Top-Left Corner Badges (Custom Highlight + Acquired Stack) */}
        {((highlightBadge?.enabled && highlightBadge.text?.trim()) || status === "sold") && (
          <div className="absolute top-3 left-3 z-20 flex flex-col items-start gap-1.5 pointer-events-none">
            {highlightBadge?.enabled && highlightBadge.text?.trim() && (
              <span
                style={{
                  backgroundColor: highlightBadge.bgColor || "#765733",
                  color: highlightBadge.textColor || "#FFFFFF",
                }}
                className="text-[11px] tracking-[0.2em] uppercase font-medium px-3.5 py-1.5 border border-black/15 shadow-xs rounded-none"
              >
                {highlightBadge.text.trim()}
              </span>
            )}
            {status === "sold" && (
              <span className="bg-[#2C241E]/95 text-[#EFE8DD] text-[11px] tracking-[0.2em] uppercase font-medium px-3.5 py-1.5 border border-[#5C4529]/50 shadow-xs rounded-none">
                ACQUIRED
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
