"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

export interface WatchGalleryProps {
  images: string[];
  watchName: string;
  status?: "active" | "draft" | "sold";
  tagline?: string;
  onShare?: () => void;
  copied?: boolean;
}

function normalizeWatchImage(url?: string | null): string {
  if (!url || typeof url !== "string") return "/logo.png";
  const trimmed = url.trim();
  if (!trimmed || trimmed === "/logo.png" || trimmed === "logo.png") return "/logo.png";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("/api/media/products/")) {
    return `/uploads/products/${trimmed.slice("/api/media/products/".length)}`;
  }
  if (trimmed.startsWith("/api/media/")) {
    return `/uploads/${trimmed.slice("/api/media/".length)}`;
  }
  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("/assets/")) return trimmed;
  if (trimmed.startsWith("uploads/") || trimmed.startsWith("assets/")) return `/${trimmed}`;
  if (trimmed.startsWith("products/")) return `/uploads/${trimmed}`;
  if (trimmed.startsWith("/")) return trimmed;
  return `/uploads/products/${trimmed}`;
}

export default function WatchGallery({
  images: rawImages,
  watchName,
  status,
}: WatchGalleryProps) {
  // Filter out falsy/empty values; normalize paths; guarantee at least one valid image
  const cleanImages = (rawImages || []).filter(Boolean).map(normalizeWatchImage);
  const images = cleanImages.length > 0 ? cleanImages : ["/logo.png"];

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
          className="flex flex-row sm:flex-col gap-2.5 w-full sm:w-[64px] md:w-[72px] shrink-0 overflow-x-auto sm:overflow-y-auto max-h-[580px] py-1 sm:py-0"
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
                className={`relative aspect-[4/5] w-14 sm:w-full shrink-0 overflow-hidden transition-all duration-200 cursor-pointer rounded-none bg-[#EFE8DD] ${
                  isActive
                    ? "border-2 border-[#5C4529] shadow-sm ring-1 ring-[#5C4529]/30"
                    : "border border-[#5C4529]/25 hover:border-[#5C4529]/60 opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={imgSrc}
                  alt={`${watchName} thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover rounded-none"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (target.src !== "/logo.png") target.src = "/logo.png";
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
                  className="w-full h-full object-cover select-none"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (target.src !== "/logo.png") target.src = "/logo.png";
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Top-Left: Sold Badge (ONLY overlay control preserved) */}
        {status === "sold" && (
          <div className="absolute top-3 left-3 z-20 bg-[#2C241E]/95 text-[#EFE8DD] text-[10px] tracking-[0.2em] uppercase font-medium px-2.5 py-1 border border-[#5C4529]/50 shadow-xs rounded-none pointer-events-none">
            ACQUIRED
          </div>
        )}
      </div>
    </div>
  );
}
