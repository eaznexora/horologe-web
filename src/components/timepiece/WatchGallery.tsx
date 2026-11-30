"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Play,
  Pause,
  X,
  Share2,
  Check,
} from "lucide-react";

export interface WatchGalleryProps {
  images: string[];
  watchName: string;
  status?: "active" | "draft" | "sold";
  tagline?: string;
  onShare?: () => void;
  copied?: boolean;
}

const INTERVAL = 4000; // 4 seconds auto-slide cycle
const TICK = 50; // 50ms progress step

export default function WatchGallery({
  images: rawImages,
  watchName,
  status,
  tagline,
  onShare,
  copied = false,
}: WatchGalleryProps) {
  // Filter out falsy/empty values; guarantee at least one valid image
  const cleanImages = (rawImages || []).filter(Boolean);
  const images = cleanImages.length > 0 ? cleanImages : ["/logo.png"];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const galleryRef = useRef<HTMLDivElement>(null);

  // Manual navigation handlers
  const handleSelectImage = useCallback((index: number) => {
    setActiveIndex(index);
    setProgress(0);
  }, []);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % images.length);
    setProgress(0);
  }, [images.length]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    setProgress(0);
  }, [images.length]);

  // Auto-looping timer with smooth progress bar
  useEffect(() => {
    if (images.length <= 1 || isPaused || isHovered || isLightboxOpen) {
      return;
    }

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + (TICK / INTERVAL) * 100;
        if (next >= 100) {
          setActiveIndex((current) => (current + 1) % images.length);
          return 0;
        }
        return next;
      });
    }, TICK);

    return () => clearInterval(timer);
  }, [images.length, isPaused, isHovered, isLightboxOpen]);

  // Keyboard navigation: Escape for lightbox, ArrowLeft/Right for slides
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLightboxOpen) {
        if (e.key === "Escape") {
          setIsLightboxOpen(false);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          handlePrev();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          handleNext();
        }
        return;
      }

      // When hovering over the gallery stage on desktop
      if (isHovered) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          handlePrev();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          handleNext();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, isHovered, handlePrev, handleNext]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (isLightboxOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isLightboxOpen]);

  // Touch swipe support on mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsHovered(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = touchStartX.current - e.changedTouches[0].clientX;
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;

    // Detect intentional horizontal swipe (>40px and wider than vertical displacement)
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    // Resume auto-play after 2s pause
    setTimeout(() => {
      setIsHovered(false);
    }, 2000);
  };

  return (
    <>
      {/* ========================================================= */}
      {/* MAIN GALLERY CONTAINER                                    */}
      {/* Desktop: Thumbnails on left (md:order-1), Stage on right  */}
      {/* Mobile: Stage on top (order-1), Thumbnails below (order-2)*/}
      {/* ========================================================= */}
      <div
        ref={galleryRef}
        className="flex flex-col md:flex-row gap-3 lg:gap-4 items-start w-full select-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* 1. THUMBNAILS STRIP */}
        {images.length > 1 && (
          <div
            className="flex flex-row md:flex-col gap-2 sm:gap-2.5 w-full md:w-[72px] lg:w-[80px] shrink-0 order-2 md:order-1 overflow-x-auto md:overflow-y-auto max-h-[620px] py-1 md:py-0"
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
                  className={`relative aspect-[4/5] w-16 sm:w-20 md:w-full shrink-0 overflow-hidden transition-all duration-200 cursor-pointer rounded-none bg-[#EFE8DD] ${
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

        {/* 2. MAIN GALLERY STAGE */}
        <div
          className="flex-1 w-full order-1 md:order-2 aspect-[4/5] max-h-[620px] bg-[#EFE8DD] border border-[#5C4529]/15 rounded-none relative overflow-hidden group shadow-sm"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Crossfade + Micro-scale Image Slides */}
          <div className="relative w-full h-full overflow-hidden">
            {images.map((src, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={`slide-${idx}`}
                  className={`absolute inset-0 p-3 sm:p-5 flex items-center justify-center transition-all duration-700 ease-out cursor-zoom-in ${
                    isActive
                      ? "opacity-100 scale-100 pointer-events-auto z-10"
                      : "opacity-0 scale-[0.97] pointer-events-none z-0"
                  }`}
                  onClick={() => setIsLightboxOpen(true)}
                  title="Click to inspect high-resolution details"
                >
                  <img
                    src={src}
                    alt={`${watchName} - Perspective ${idx + 1}`}
                    className="w-full h-full object-contain filter drop-shadow-sm select-none transition-transform duration-500 hover:scale-[1.015]"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (target.src !== "/logo.png") target.src = "/logo.png";
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Top-Left: Sold Badge */}
          {status === "sold" && (
            <div className="absolute top-3 left-3 z-20 bg-[#2C241E]/95 text-[#EFE8DD] text-[10px] tracking-[0.2em] uppercase font-medium px-2.5 py-1 border border-[#5C4529]/50 shadow-xs rounded-none pointer-events-none">
              ACQUIRED
            </div>
          )}

          {/* Bottom-Left: Perspective Counter */}
          {images.length > 1 && (
            <div className="absolute bottom-3 left-3 z-20 bg-[#2C241E]/80 text-[#EFE8DD] text-[10px] font-mono tracking-widest px-2.5 py-1 border border-[#5C4529]/40 backdrop-blur-xs rounded-none select-none pointer-events-none">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(images.length).padStart(2, "0")}
            </div>
          )}

          {/* Top-Right: Luxury Control Cluster (Zoom Inspect, Pause/Play, Share) */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {/* Zoom Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(true);
              }}
              title="Inspect Full Resolution"
              aria-label="Inspect Full Resolution"
              className="w-8 h-8 sm:w-8.5 sm:h-8.5 bg-[#2C241E]/80 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/40 flex items-center justify-center rounded-none shadow-sm transition-colors cursor-pointer backdrop-blur-xs"
            >
              <Maximize2 size={15} strokeWidth={1.8} />
            </button>

            {/* Auto-Slide Pause/Play Pill */}
            {images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPaused((prev) => !prev);
                }}
                title={isPaused ? "Resume Auto-Rotation" : "Pause Auto-Rotation"}
                aria-label={isPaused ? "Resume Auto-Rotation" : "Pause Auto-Rotation"}
                className="w-8 h-8 sm:w-8.5 sm:h-8.5 bg-[#2C241E]/80 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/40 flex items-center justify-center rounded-none shadow-sm transition-colors cursor-pointer backdrop-blur-xs"
              >
                {isPaused ? (
                  <Play size={13} strokeWidth={1.8} />
                ) : (
                  <Pause size={13} strokeWidth={1.8} />
                )}
              </button>
            )}

            {/* Optional Share Button */}
            {onShare && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare();
                }}
                title="Share Timepiece"
                aria-label="Share Timepiece"
                className="w-8 h-8 sm:w-8.5 sm:h-8.5 bg-[#2C241E]/80 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/40 flex items-center justify-center rounded-none shadow-sm transition-colors cursor-pointer backdrop-blur-xs"
              >
                {copied ? (
                  <Check size={14} className="text-[#EFE8DD]" />
                ) : (
                  <Share2 size={14} strokeWidth={1.8} />
                )}
              </button>
            )}
          </div>

          {/* Navigation Arrows: Crisp Bronze Controls */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label="Previous timepiece perspective"
                className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 bg-[#2C241E]/85 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/40 flex items-center justify-center rounded-none shadow-md transition-all cursor-pointer opacity-75 hover:opacity-100"
              >
                <ArrowLeft size={16} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                aria-label="Next timepiece perspective"
                className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 bg-[#2C241E]/85 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/40 flex items-center justify-center rounded-none shadow-md transition-all cursor-pointer opacity-75 hover:opacity-100"
              >
                <ArrowRight size={16} strokeWidth={1.8} />
              </button>
            </>
          )}

          {/* Thin Bronze Bottom Progress Bar */}
          {images.length > 1 && (
            <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#5C4529]/15 z-20 overflow-hidden">
              <div
                className={`h-full bg-[#5C4529] transition-all duration-75 ease-linear ${
                  isHovered || isPaused ? "opacity-40" : "opacity-100"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. CLICK-TO-INSPECT FULL RESOLUTION LIGHTBOX MODAL        */}
      {/* ========================================================= */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1613]/96 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 md:p-8 animate-in fade-in duration-300 select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Full-Resolution Timepiece Inspection"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsLightboxOpen(false);
            }
          }}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#5C4529]/30">
            <div>
              <h3 className="font-serif uppercase text-[#EFE8DD] text-sm sm:text-base md:text-lg tracking-wider font-normal">
                {watchName}
              </h3>
              <p className="text-[11px] sm:text-xs text-[#9E8E7D] tracking-wide font-sans">
                {tagline || "Horologe Royale High-Definition Inspection"}
              </p>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <span className="text-xs sm:text-sm font-mono text-[#D5CEC5] tracking-widest">
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(images.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                className="border border-[#5C4529]/50 bg-[#2C241E]/80 hover:bg-[#5C4529] text-[#EFE8DD] p-2 transition-colors cursor-pointer rounded-none"
                aria-label="Close Inspection Modal (ESC)"
              >
                <X size={20} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {/* Modal Center Image Stage */}
          <div className="relative w-full flex-1 flex items-center justify-center p-2 sm:p-6 overflow-hidden">
            {images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 bg-[#2C241E]/85 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/50 flex items-center justify-center rounded-none shadow-2xl transition-all cursor-pointer"
                aria-label="Previous Perspective"
              >
                <ArrowLeft size={20} strokeWidth={1.8} />
              </button>
            )}

            <img
              src={images[activeIndex]}
              alt={`${watchName} - Inspection View ${activeIndex + 1}`}
              className="max-h-[72vh] sm:max-h-[76vh] max-w-[88vw] object-contain shadow-2xl select-none"
              onClick={(e) => e.stopPropagation()}
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement;
                if (target.src !== "/logo.png") target.src = "/logo.png";
              }}
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 bg-[#2C241E]/85 hover:bg-[#5C4529] text-[#EFE8DD] border border-[#5C4529]/50 flex items-center justify-center rounded-none shadow-2xl transition-all cursor-pointer"
                aria-label="Next Perspective"
              >
                <ArrowRight size={20} strokeWidth={1.8} />
              </button>
            )}
          </div>

          {/* Modal Footer: Strip & Keyboard Hint */}
          <div className="flex flex-col sm:flex-row items-center justify-between pt-3 sm:pt-4 border-t border-[#5C4529]/30 gap-2">
            <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
              {images.map((src, idx) => (
                <button
                  key={`modal-thumb-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectImage(idx);
                  }}
                  className={`relative w-12 sm:w-14 aspect-[4/5] overflow-hidden bg-[#2C241E] cursor-pointer transition-all rounded-none ${
                    idx === activeIndex
                      ? "border-2 border-[#5C4529] scale-105"
                      : "border border-[#5C4529]/30 opacity-60 hover:opacity-100"
                  }`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (target.src !== "/logo.png") target.src = "/logo.png";
                    }}
                  />
                </button>
              ))}
            </div>

            <span className="text-[10px] sm:text-[11px] text-[#A69989] font-mono tracking-widest uppercase hidden sm:inline">
              Use Arrow keys &larr; &rarr; to browse &bull; ESC to exit
            </span>
          </div>
        </div>
      )}
    </>
  );
}
