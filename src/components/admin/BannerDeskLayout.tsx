"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Upload,
  RefreshCw,
  Check,
  AlertCircle,
  Eye,
  ArrowUpRight,
  Smartphone,
  Monitor,
  Film,
  Image as ImageIcon,
  Save,
  RotateCcw,
  ArrowLeft,
  Info,
  Link as LinkIcon,
} from "lucide-react";

export interface SlotConfig {
  slotKey: string;
  section: string;
  title: string;
  description: string;
  defaultDesktop: string;
  defaultMobile?: string;
  recommendedDims: string;
  mediaType: "image" | "video";
  hasMobileOverride: boolean;
}

export interface BannerSlotState {
  desktopUrl: string;
  mobileUrl: string;
  linkUrl?: string;
  mediaType: "image" | "video";
  isActive?: boolean;
}

const BANNER_PAGES = [
  { key: "home", label: "Home Page", href: "/admin/banners/home" },
  { key: "collections", label: "Collections Page", href: "/admin/banners/collections" },
  { key: "sell-your-luxury", label: "Sell Your Luxury", href: "/admin/banners/sell-your-luxury" },
  { key: "concierge", label: "Concierge & Contact", href: "/admin/banners/concierge" },
  { key: "auth", label: "Sign In / Log In", href: "/admin/banners/auth" },
  { key: "insights", label: "Insights Page", href: "/admin/banners/insights" },
  { key: "about-us", label: "About Us Page", href: "/admin/banners/about-us" },
];

function isVideoExtension(url?: string): boolean {
  if (!url) return false;
  return Boolean(url.match(/\.(mp4|webm|mov|m4v)(\?.*)?$/i));
}

function isImageExtension(url?: string): boolean {
  if (!url) return false;
  return Boolean(url.match(/\.(png|jpg|jpeg|webp|gif|svg)(\?.*)?$/i));
}

interface BannerDeskLayoutProps {
  pageKey: "collections" | "sell-your-luxury" | "concierge" | "auth" | "home" | "insights" | "about-us";
  pageTitle: string;
  breadcrumbLabel: string;
  pageSubtitle: string;
  storefrontHref: string;
  slots: SlotConfig[];
  noticeBanner?: string;
  extraSectionKey?: string;
  extraSectionLabel?: string;
  extraSectionNode?: React.ReactNode;
}

export default function BannerDeskLayout({
  pageKey,
  pageTitle,
  breadcrumbLabel,
  pageSubtitle,
  storefrontHref,
  slots,
  noticeBanner,
  extraSectionKey,
  extraSectionLabel,
  extraSectionNode,
}: BannerDeskLayoutProps) {
  const [banners, setBanners] = useState<Record<string, BannerSlotState>>({});
  const [loading, setLoading] = useState(true);
  const [savingSlot, setSavingSlot] = useState<string | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [activeSectionFilter, setActiveSectionFilter] = useState<string>("all");

  const desktopFileInputs = useRef<Record<string, HTMLInputElement | null>>({});
  const mobileFileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    fetchBanners();
  }, [pageKey]);

  const fetchBanners = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/banners?page=${pageKey}&t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success && data.banners) {
        setBanners(data.banners);
      }
    } catch (err) {
      console.error(`Failed to load ${pageKey} banners:`, err);
      showNotification("error", "Failed to retrieve banner configurations.");
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((current) => (current?.message === message ? null : current));
    }, 4500);
  };

  const handleInputChange = (
    slotKey: string,
    field: "desktopUrl" | "mobileUrl" | "linkUrl",
    value: string
  ) => {
    setBanners((prev) => {
      const existing = prev[slotKey];
      let newMediaType = existing?.mediaType;
      if (field === "desktopUrl" || field === "mobileUrl") {
        if (isVideoExtension(value)) {
          newMediaType = "video";
        } else if (isImageExtension(value)) {
          newMediaType = "image";
        }
      }

      return {
        ...prev,
        [slotKey]: {
          desktopUrl: field === "desktopUrl" ? value : existing?.desktopUrl || "",
          mobileUrl: field === "mobileUrl" ? value : existing?.mobileUrl || "",
          linkUrl: field === "linkUrl" ? value : existing?.linkUrl || "",
          mediaType: newMediaType || existing?.mediaType || "image",
          isActive: existing?.isActive !== false,
        },
      };
    });
  };

  const handleSetMediaType = (slotKey: string, type: "image" | "video") => {
    setBanners((prev) => ({
      ...prev,
      [slotKey]: {
        desktopUrl: prev[slotKey]?.desktopUrl || "",
        mobileUrl: prev[slotKey]?.mobileUrl || "",
        linkUrl: prev[slotKey]?.linkUrl || "",
        mediaType: type,
        isActive: prev[slotKey]?.isActive !== false,
      },
    }));
  };

  const handleToggleActive = async (slot: SlotConfig, active: boolean) => {
    const current = banners[slot.slotKey] || {
      desktopUrl: "",
      mobileUrl: "",
      linkUrl: "",
      mediaType: slot.mediaType,
      isActive: true,
    };

    const updatedState = {
      ...current,
      isActive: active,
    };

    // Update local state immediately for instant responsive feedback
    setBanners((prev) => ({
      ...prev,
      [slot.slotKey]: updatedState,
    }));

    // Immediately persist to MongoDB Atlas
    try {
      const res = await fetch("/api/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          page: pageKey,
          slotKey: slot.slotKey,
          desktopUrl: current.desktopUrl || slot.defaultDesktop || "",
          mobileUrl: current.mobileUrl || slot.defaultMobile || "",
          linkUrl: current.linkUrl || "",
          mediaType: current.mediaType || slot.mediaType,
          isActive: active,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update banner status");
      }

      showNotification(
        "success",
        `Slot "${slot.title}" is now ${active ? "ACTIVE" : "PAUSED"}.`
      );
    } catch (err: any) {
      console.error("Status toggle error:", err);
      showNotification("error", err.message || "Failed to update banner status.");
      // Rollback on error
      setBanners((prev) => ({
        ...prev,
        [slot.slotKey]: current,
      }));
    }
  };

  const handleFileUpload = async (
    slotKey: string,
    target: "desktop" | "mobile",
    file: File
  ) => {
    const uploadKey = `${slotKey}-${target}`;
    setUploadingTarget(uploadKey);

    try {
      const isVideoFile =
        file.type.startsWith("video/") ||
        Boolean(file.name.match(/\.(mp4|webm|mov|m4v)$/i));
      const detectedType: "image" | "video" = isVideoFile ? "video" : "image";

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload-media", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Upload failed");
      }

      const mediaUrl = data.url;
      setBanners((prev) => ({
        ...prev,
        [slotKey]: {
          desktopUrl: target === "desktop" ? mediaUrl : prev[slotKey]?.desktopUrl || "",
          mobileUrl: target === "mobile" ? mediaUrl : prev[slotKey]?.mobileUrl || "",
          linkUrl: prev[slotKey]?.linkUrl || "",
          mediaType: detectedType,
          isActive: prev[slotKey]?.isActive !== false,
        },
      }));

      showNotification(
        "success",
        `Media uploaded successfully (${detectedType.toUpperCase()}): ${data.filename}`
      );
    } catch (err: any) {
      console.error("Upload error:", err);
      showNotification("error", err.message || "File upload failed.");
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSaveSlot = async (slot: SlotConfig) => {
    setSavingSlot(slot.slotKey);
    try {
      const current = banners[slot.slotKey] || {
        desktopUrl: "",
        mobileUrl: "",
        linkUrl: "",
        mediaType: slot.mediaType,
        isActive: true,
      };

      const resolvedMediaType = current.mediaType || slot.mediaType;

      const res = await fetch("/api/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          page: pageKey,
          slotKey: slot.slotKey,
          desktopUrl: current.desktopUrl,
          mobileUrl: current.mobileUrl,
          linkUrl: current.linkUrl || "",
          mediaType: resolvedMediaType,
          isActive: current.isActive !== false,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Save failed");
      }

      if (data.banner) {
        setBanners((prev) => ({
          ...prev,
          [slot.slotKey]: {
            desktopUrl: data.banner.desktopUrl ?? current.desktopUrl ?? "",
            mobileUrl: data.banner.mobileUrl ?? current.mobileUrl ?? "",
            linkUrl: data.banner.linkUrl ?? current.linkUrl ?? "",
            mediaType: data.banner.mediaType || resolvedMediaType,
            isActive: data.banner.isActive !== false,
          },
        }));
      }

      showNotification("success", `Slot "${slot.title}" successfully saved to MongoDB Atlas.`);
    } catch (err: any) {
      console.error("Save error:", err);
      showNotification("error", err.message || "Failed to save banner slot.");
    } finally {
      setSavingSlot(null);
    }
  };

  const handleResetSlot = async (slot: SlotConfig) => {
    if (!confirm(`Reset "${slot.title}" to original default asset?`)) return;

    setSavingSlot(slot.slotKey);
    try {
      const res = await fetch(
        `/api/banners?page=${pageKey}&slotKey=${encodeURIComponent(slot.slotKey)}`,
        {
          method: "DELETE",
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Reset failed");
      }

      setBanners((prev) => {
        const next = { ...prev };
        delete next[slot.slotKey];
        return next;
      });

      showNotification("success", `Slot "${slot.title}" reset to default.`);
    } catch (err: any) {
      console.error("Reset error:", err);
      showNotification("error", err.message || "Failed to reset banner slot.");
    } finally {
      setSavingSlot(null);
    }
  };

  const sections = Array.from(new Set(slots.map((s) => s.section)));

  const filteredSlots =
    activeSectionFilter === "all"
      ? slots
      : slots.filter((s) => s.section === activeSectionFilter);

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 font-sans">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DFCFC0]">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[#7A6C5E] mb-2 font-medium">
            <Link
              href="/admin/banners/home"
              className="hover:text-[#2C241E] transition-colors flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Banners
            </Link>
            <span>/</span>
            <span className="text-[#5C4529] font-semibold">{breadcrumbLabel}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-serif text-[#2C241E] font-normal tracking-tight uppercase">
            {pageTitle}
          </h1>
          <p className="text-sm text-[#7A6C5E] mt-1">{pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Page Selector Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs uppercase tracking-wider text-[#7A6C5E] font-medium hidden sm:inline">
              Page:
            </label>
            <select
              value={pageKey}
              onChange={(e) => {
                const target = BANNER_PAGES.find((p) => p.key === e.target.value);
                if (target) window.location.href = target.href;
              }}
              className="px-3 py-2 border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] text-xs font-semibold uppercase tracking-wider rounded-none cursor-pointer focus:outline-none focus:border-[#5C4529] transition-colors"
            >
              {BANNER_PAGES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <Link
            href={storefrontHref}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#DFCFC0] bg-[#FAF6F0] text-[#5C4529] hover:bg-[#EFE8DD] text-xs font-semibold uppercase tracking-widest transition-colors rounded-none"
          >
            <span>View Page</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={fetchBanners}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#5C4529] text-[#FAF6F0] hover:bg-[#4A3720] text-xs font-semibold uppercase tracking-widest transition-colors rounded-none disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {/* Notice Callout (if any, e.g. for Auth) */}
      {noticeBanner && (
        <div className="p-4 border border-[#DFCFC0] bg-[#EFE8DD]/70 text-xs text-[#2C241E] leading-relaxed flex items-start gap-3 rounded-none">
          <Info className="w-4 h-4 text-[#5C4529] shrink-0 mt-0.5" />
          <div>{noticeBanner}</div>
        </div>
      )}

      {/* Notification Banner */}
      {notification && (
        <div
          className={`p-4 border text-xs tracking-wide uppercase font-medium flex items-center justify-between rounded-none transition-all ${
            notification.type === "success"
              ? "bg-[#FAF6F0] border-[#5C4529] text-[#5C4529]"
              : "bg-[#2C241E] border-[#5C4529] text-[#FAF6F0]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === "success" ? (
              <Check className="w-4 h-4 text-[#5C4529] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#C6B29A] shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className={`text-xs uppercase tracking-wider underline cursor-pointer ${
              notification.type === "success"
                ? "text-[#7A6C5E] hover:text-[#2C241E]"
                : "text-[#C6B29A] hover:text-[#FAF6F0]"
            }`}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Section Filter Pills */}
      {sections.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setActiveSectionFilter("all")}
            className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-medium transition-all rounded-none border cursor-pointer ${
              activeSectionFilter === "all"
                ? "bg-[#2C241E] text-[#FAF6F0] border-[#2C241E]"
                : "bg-[#FAF6F0] text-[#7A6C5E] border-[#DFCFC0] hover:border-[#5C4529]"
            }`}
          >
            All Sections ({slots.length})
          </button>

          {sections.map((sec) => {
            const count = slots.filter((s) => s.section === sec).length;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSectionFilter(sec)}
                className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-medium transition-all rounded-none border cursor-pointer ${
                  activeSectionFilter === sec
                    ? "bg-[#2C241E] text-[#FAF6F0] border-[#2C241E]"
                    : "bg-[#FAF6F0] text-[#7A6C5E] border-[#DFCFC0] hover:border-[#5C4529]"
                }`}
              >
                {sec} ({count})
              </button>
            );
          })}

          {extraSectionNode && extraSectionKey && extraSectionLabel && (
            <button
              type="button"
              onClick={() => setActiveSectionFilter(extraSectionKey)}
              className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-medium transition-all rounded-none border cursor-pointer ${
                activeSectionFilter === extraSectionKey
                  ? "bg-[#2C241E] text-[#FAF6F0] border-[#2C241E]"
                  : "bg-[#FAF6F0] text-[#7A6C5E] border-[#DFCFC0] hover:border-[#5C4529]"
              }`}
            >
              {extraSectionLabel}
            </button>
          )}
        </div>
      )}

      {/* Custom Section (e.g. Homepage Brand Marquee Logos) */}
      {extraSectionNode &&
        (activeSectionFilter === "all" || activeSectionFilter === extraSectionKey) && (
          <div>{extraSectionNode}</div>
        )}

      {/* Banner Cards Grid */}
      <div className="space-y-6">
        {filteredSlots.map((slot) => {
          const liveData = banners[slot.slotKey];
          const hasCustomDesktop = Boolean(liveData?.desktopUrl && liveData.desktopUrl.trim() !== "");
          const hasCustomMobile = Boolean(liveData?.mobileUrl && liveData.mobileUrl.trim() !== "");
          const hasCustomLink = Boolean(liveData?.linkUrl && liveData.linkUrl.trim() !== "");

          const activeDesktopSrc = liveData?.desktopUrl || slot.defaultDesktop;
          const activeMobileSrc =
            liveData?.mobileUrl || slot.defaultMobile || liveData?.desktopUrl || slot.defaultDesktop;

          // Auto-detect whether desktop source is video or image
          const detectedType = isVideoExtension(activeDesktopSrc)
            ? "video"
            : isImageExtension(activeDesktopSrc)
            ? "image"
            : liveData?.mediaType || slot.mediaType;

          const currentMediaType = liveData?.mediaType || detectedType;
          // Actual video rendering check: must be marked video AND not have an image extension
          const isActuallyVideo =
            currentMediaType === "video" &&
            !isImageExtension(activeDesktopSrc) &&
            Boolean(isVideoExtension(activeDesktopSrc) || activeDesktopSrc.startsWith("blob:") || activeDesktopSrc.includes("/video"));

          const isSaving = savingSlot === slot.slotKey;
          const isUploadingDesktop = uploadingTarget === `${slot.slotKey}-desktop`;
          const isUploadingMobile = uploadingTarget === `${slot.slotKey}-mobile`;

          return (
            <div
              key={slot.slotKey}
              className="border border-[#DFCFC0] bg-[#FAF6F0] rounded-none shadow-xs overflow-hidden"
            >
              {/* Card Header Strip */}
              <div className="bg-[#EFE8DD] px-5 py-3.5 border-b border-[#DFCFC0] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 bg-[#5C4529] inline-block" />
                  <div>
                    <span className="text-[11px] uppercase tracking-widest text-[#7A6C5E] font-medium block">
                      {slot.section}
                    </span>
                    <h3 className="text-base font-serif text-[#2C241E] font-semibold tracking-wide">
                      {slot.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Active / Inactive Status Toggle with Instant MongoDB Persistence */}
                  <button
                    type="button"
                    onClick={() => handleToggleActive(slot, !(liveData?.isActive !== false))}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-none border transition-colors cursor-pointer select-none ${
                      liveData?.isActive !== false
                        ? "bg-[#FAF6F0] text-[#5C4529] border-[#5C4529]"
                        : "bg-[#2C241E] text-[#C6B29A] border-[#2C241E]"
                    }`}
                    title="Click to toggle banner active or paused state"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        liveData?.isActive !== false ? "bg-[#5C4529]" : "bg-[#7A6C5E]"
                      }`}
                    />
                    <span>{liveData?.isActive !== false ? "Active" : "Paused"}</span>
                  </button>

                  {/* Manual Image | Video Toggle Pill */}
                  <div className="flex items-center gap-0.5 bg-[#FAF6F0] border border-[#DFCFC0] p-0.5 rounded-none">
                    <button
                      type="button"
                      onClick={() => handleSetMediaType(slot.slotKey, "image")}
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-none transition-colors cursor-pointer ${
                        currentMediaType === "image"
                          ? "bg-[#5C4529] text-[#FAF6F0]"
                          : "text-[#7A6C5E] hover:text-[#2C241E]"
                      }`}
                    >
                      Image
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetMediaType(slot.slotKey, "video")}
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-none transition-colors cursor-pointer ${
                        currentMediaType === "video"
                          ? "bg-[#5C4529] text-[#FAF6F0]"
                          : "text-[#7A6C5E] hover:text-[#2C241E]"
                      }`}
                    >
                      Video
                    </button>
                  </div>

                  <span className="text-xs text-[#7A6C5E] font-medium flex items-center gap-1.5">
                    {currentMediaType === "video" ? (
                      <Film className="w-3.5 h-3.5 text-[#5C4529]" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-[#5C4529]" />
                    )}
                    <span className="font-['Times_New_Roman',serif] text-xs">
                      {slot.recommendedDims}
                    </span>
                  </span>

                  <span
                    className={`px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-none border ${
                      hasCustomDesktop || hasCustomMobile || hasCustomLink
                        ? "bg-[#5C4529] text-[#FAF6F0] border-[#5C4529]"
                        : "bg-[#FAF6F0] text-[#7A6C5E] border-[#DFCFC0]"
                    }`}
                  >
                    {hasCustomDesktop || hasCustomMobile || hasCustomLink ? "Live Custom" : "Default Asset"}
                  </span>
                </div>
              </div>

              {/* Main Body Grid: Left Preview + Right Controls */}
              <div className="p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Preview Column (5 cols) */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-[#7A6C5E] font-medium flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#5C4529]" />
                      Visual Preview
                    </span>
                    <span className="text-[11px] text-[#7A6C5E]">
                      {isActuallyVideo ? "HTML5 Autoloop Video" : "Live Image Frame"}
                    </span>
                  </div>

                  <div className="relative border border-[#DFCFC0] bg-[#2C241E] aspect-video w-full overflow-hidden flex items-center justify-center">
                    {activeDesktopSrc ? (
                      isActuallyVideo ? (
                        <video
                          key={activeDesktopSrc}
                          src={activeDesktopSrc}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={activeDesktopSrc}
                          alt={slot.title}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            if (slot.defaultDesktop) {
                              (e.currentTarget as HTMLImageElement).src = slot.defaultDesktop;
                            }
                          }}
                        />
                      )
                    ) : (
                      <div className="text-center p-6 text-[#DFCFC0] text-xs font-sans">
                        <span className="block font-serif text-sm uppercase text-[#FAF6F0] mb-1">
                          Pure Ivory Canvas
                        </span>
                        <span>No image configured. Renders default #FAF6F0 background.</span>
                      </div>
                    )}

                    <div className="absolute top-2 left-2 bg-[#2C241E]/80 px-2 py-0.5 text-[10px] text-[#FAF6F0] tracking-wider uppercase font-mono">
                      {slot.slotKey}
                    </div>

                    {liveData?.isActive === false && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="px-3 py-1 bg-[#2C241E] text-[#FAF6F0] border border-[#DFCFC0] text-xs font-semibold tracking-widest uppercase">
                          PAUSED IN STOREFRONT
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-[#7A6C5E] leading-relaxed">{slot.description}</p>
                </div>

                {/* Right Controls Column (7 cols) */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Desktop Variant Control */}
                  <div className="p-4 border border-[#DFCFC0] bg-white/70 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs uppercase tracking-wider text-[#2C241E] font-semibold flex items-center gap-2">
                        <Monitor className="w-3.5 h-3.5 text-[#5C4529]" />
                        <span>Desktop Media Path or URL</span>
                      </label>
                      <span className="text-[10px] text-[#7A6C5E] font-mono truncate max-w-[200px]">
                        Default: {slot.defaultDesktop || "None (Transparent)"}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={liveData?.desktopUrl ?? ""}
                        placeholder={slot.defaultDesktop || "e.g. /api/media/banners/... or URL"}
                        onChange={(e) =>
                          handleInputChange(slot.slotKey, "desktopUrl", e.target.value)
                        }
                        className="flex-1 px-3 py-2 text-xs border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] font-mono rounded-none"
                      />

                      {/* Universal file upload: accepts both images and videos */}
                      <input
                        type="file"
                        ref={(el) => {
                          desktopFileInputs.current[slot.slotKey] = el;
                        }}
                        accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,image/*,video/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(slot.slotKey, "desktop", file);
                        }}
                      />

                      <button
                        type="button"
                        disabled={isUploadingDesktop}
                        onClick={() => desktopFileInputs.current[slot.slotKey]?.click()}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-[#5C4529] bg-[#EFE8DD] text-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-xs font-semibold uppercase tracking-wider transition-colors rounded-none disabled:opacity-50 shrink-0"
                      >
                        <Upload
                          className={`w-3.5 h-3.5 ${isUploadingDesktop ? "animate-spin" : ""}`}
                        />
                        <span>{isUploadingDesktop ? "Uploading..." : "Upload File"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Optional Mobile Variant Control */}
                  {slot.hasMobileOverride && (
                    <div className="p-4 border border-[#DFCFC0] bg-white/70 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs uppercase tracking-wider text-[#2C241E] font-semibold flex items-center gap-2">
                          <Smartphone className="w-3.5 h-3.5 text-[#5C4529]" />
                          <span>Mobile Viewport Media Path (Optional)</span>
                        </label>
                        <span className="text-[10px] text-[#7A6C5E] font-mono truncate max-w-[200px]">
                          {slot.defaultMobile
                            ? `Default: ${slot.defaultMobile}`
                            : "Falls back to Desktop"}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={liveData?.mobileUrl ?? ""}
                          placeholder={slot.defaultMobile || "Leave empty to inherit desktop banner"}
                          onChange={(e) =>
                            handleInputChange(slot.slotKey, "mobileUrl", e.target.value)
                          }
                          className="flex-1 px-3 py-2 text-xs border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] font-mono rounded-none"
                        />

                        {/* Universal file upload: accepts both images and videos */}
                        <input
                          type="file"
                          ref={(el) => {
                            mobileFileInputs.current[slot.slotKey] = el;
                          }}
                          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,image/*,video/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFileUpload(slot.slotKey, "mobile", file);
                          }}
                        />

                        <button
                          type="button"
                          disabled={isUploadingMobile}
                          onClick={() => mobileFileInputs.current[slot.slotKey]?.click()}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-[#5C4529] bg-[#EFE8DD] text-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-xs font-semibold uppercase tracking-wider transition-colors rounded-none disabled:opacity-50 shrink-0"
                        >
                          <Upload
                            className={`w-3.5 h-3.5 ${isUploadingMobile ? "animate-spin" : ""}`}
                          />
                          <span>{isUploadingMobile ? "Uploading..." : "Upload Mobile"}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Optional Destination Redirect Link */}
                  <div className="p-4 border border-[#DFCFC0] bg-white/70 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs uppercase tracking-wider text-[#2C241E] font-semibold flex items-center gap-2">
                        <LinkIcon className="w-3.5 h-3.5 text-[#5C4529]" />
                        <span>REDIRECT DESTINATION URL (OPTIONAL)</span>
                      </label>
                      <span className="text-[10px] text-[#7A6C5E] uppercase tracking-wider bg-[#EFE8DD] px-2 py-0.5 rounded-none font-medium">
                        Leave empty for non-clickable display
                      </span>
                    </div>

                    <input
                      type="text"
                      value={liveData?.linkUrl ?? ""}
                      placeholder="e.g. /collections or /timepiece/rolex-daytona"
                      onChange={(e) =>
                        handleInputChange(slot.slotKey, "linkUrl", e.target.value)
                      }
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] rounded-none px-3.5 py-2.5 text-sm text-[#2C241E] focus:outline-none focus:border-[#5C4529] font-mono"
                    />
                  </div>

                  {/* Action Buttons Strip */}
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isSaving || (!hasCustomDesktop && !hasCustomMobile && !hasCustomLink)}
                      onClick={() => handleResetSlot(slot)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#DFCFC0] bg-transparent text-[#7A6C5E] hover:text-[#2C241E] hover:bg-[#EFE8DD] text-xs font-semibold uppercase tracking-widest transition-colors rounded-none disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset to Default</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveSlot(slot)}
                      className="inline-flex items-center gap-1.5 px-6 py-2 bg-[#5C4529] text-[#FAF6F0] hover:bg-[#4A3720] text-xs font-semibold uppercase tracking-widest transition-colors rounded-none disabled:opacity-50"
                    >
                      <Save className={`w-3.5 h-3.5 ${isSaving ? "animate-spin" : ""}`} />
                      <span>{isSaving ? "Saving..." : "Save Banner"}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
