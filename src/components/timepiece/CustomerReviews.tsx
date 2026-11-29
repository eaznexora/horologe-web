"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Star,
  Check,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import LuxurySelect from "@/components/ui/LuxurySelect";

export interface ReviewItem {
  _id: string;
  timepieceId: string;
  timepieceSlug?: string;
  userId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  conditionRating: string;
  deliveryRating: string;
  experienceRating: string;
  isVerifiedBuyer: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewSummary {
  totalCount: number;
  verifiedCount: number;
  averageRating: number;
  starDistribution: Array<{
    stars: string;
    starNum: number;
    count: number;
    percent: number;
  }>;
}

export interface CurrentUserReviewState {
  isLoggedIn: boolean;
  userId?: string;
  reviewerName?: string;
  isVerifiedBuyer: boolean;
  existingReview?: ReviewItem | null;
}

interface CustomerReviewsProps {
  timepieceId?: string;
  timepieceSlug?: string;
  timepieceName?: string;
}

function formatReviewDate(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getInitial(name?: string): string {
  if (!name || typeof name !== "string") return "C";
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed.charAt(0).toUpperCase() : "C";
}

export default function CustomerReviews({
  timepieceId,
  timepieceSlug,
  timepieceName,
}: CustomerReviewsProps) {
  const router = useRouter();
  const params = useParams();

  // Resolve effective slug from props or URL route parameter
  const routeSlug = typeof params?.slug === "string" ? params.slug : "";
  const effectiveSlug = timepieceSlug || routeSlug || "rolex-cosmograph-daytona";
  const displayName = timepieceName || "this timepiece";

  // Dynamic reviews state
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    totalCount: 0,
    verifiedCount: 0,
    averageRating: 0.0,
    starDistribution: [
      { stars: "5 star", starNum: 5, count: 0, percent: 0 },
      { stars: "4 star", starNum: 4, count: 0, percent: 0 },
      { stars: "3 star", starNum: 3, count: 0, percent: 0 },
      { stars: "2 star", starNum: 2, count: 0, percent: 0 },
      { stars: "1 star", starNum: 1, count: 0, percent: 0 },
    ],
  });
  const [currentUser, setCurrentUser] = useState<CurrentUserReviewState>({
    isLoggedIn: false,
    isVerifiedBuyer: false,
    existingReview: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Tab & Pagination State
  const [activeTab, setActiveTab] = useState<"all" | "verified">("all");
  const [page, setPage] = useState(1);
  const [isAllExpanded, setIsAllExpanded] = useState(false);
  const REVIEWS_PER_PAGE = 4;

  // Modal / Drawer State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalRating, setModalRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [modalCondition, setModalCondition] = useState("Excellent");
  const [modalDelivery, setModalDelivery] = useState("On Time");
  const [modalExperience, setModalExperience] = useState("Exceptional");
  const [modalComment, setModalComment] = useState("");
  const [openDropdown, setOpenDropdown] = useState<"condition" | "delivery" | "experience" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const CONDITION_OPTIONS = [
    "Mint / Unworn",
    "Excellent",
    "As Described",
    "Very Good",
  ];

  const DELIVERY_OPTIONS = [
    "On Time",
    "White-Glove",
    "Insured & Prompt",
    "Armored Courier",
  ];

  const EXPERIENCE_OPTIONS = [
    "Exceptional",
    "Seamless",
    "Very Good",
    "Professional",
  ];

  // Fetch reviews from MongoDB API
  const fetchReviews = useCallback(async () => {
    try {
      setIsLoading(true);
      const queryParams = new URLSearchParams();
      if (timepieceId) queryParams.set("timepieceId", timepieceId);
      if (effectiveSlug) queryParams.set("slug", effectiveSlug);

      const res = await fetch(`/api/reviews?${queryParams.toString()}&t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();

      if (data.success) {
        setReviews(data.reviews || []);
        if (data.summary) {
          setSummary(data.summary);
        }
        if (data.currentUser) {
          setCurrentUser(data.currentUser);
        }
      }
    } catch (err) {
      console.error("Failed to load customer reviews:", err);
    } finally {
      setIsLoading(false);
    }
  }, [timepieceId, effectiveSlug]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Filtering based on 2 clean tabs: All Reviews & Verified Buyers
  const filteredReviews = reviews.filter((rev) => {
    if (activeTab === "verified") return rev.isVerifiedBuyer;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE));
  const displayedReviews = isAllExpanded
    ? filteredReviews
    : filteredReviews.slice((page - 1) * REVIEWS_PER_PAGE, page * REVIEWS_PER_PAGE);

  // Reset page when switching tabs or view mode
  const handleTabChange = (tab: "all" | "verified") => {
    setActiveTab(tab);
    setPage(1);
    setIsAllExpanded(false);
  };

  // Auth Gate: Redirect unauthenticated collectors or open review drawer
  const handleWriteReviewClick = () => {
    if (!currentUser.isLoggedIn) {
      const redirectUrl =
        typeof window !== "undefined"
          ? window.location.pathname
          : `/timepiece/${effectiveSlug}`;
      router.push(`/login?reason=review&redirect=${encodeURIComponent(redirectUrl)}`);
      return;
    }

    // Prepopulate modal if existing review exists
    if (currentUser.existingReview) {
      setModalRating(currentUser.existingReview.rating || 5);
      setModalComment(currentUser.existingReview.comment || "");
      setModalCondition(currentUser.existingReview.conditionRating || "Excellent");
      setModalDelivery(currentUser.existingReview.deliveryRating || "On Time");
      setModalExperience(currentUser.existingReview.experienceRating || "Exceptional");
    } else {
      setModalRating(5);
      setModalComment("");
      setModalCondition("Excellent");
      setModalDelivery("On Time");
      setModalExperience("Exceptional");
    }

    setSubmitError(null);
    setSubmitSuccess(false);
    setOpenDropdown(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setOpenDropdown(null);
  };

  // Submit review handler
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!modalComment.trim()) {
      setSubmitError("Please share details about your acquisition experience.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timepieceId,
          timepieceSlug: effectiveSlug,
          rating: modalRating,
          comment: modalComment.trim(),
          conditionRating: modalCondition,
          deliveryRating: modalDelivery,
          experienceRating: modalExperience,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to save your review at this time.");
      }

      setSubmitSuccess(true);
      await fetchReviews();
      setTimeout(() => {
        closeModal();
        setSubmitSuccess(false);
      }, 1000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Submission failed";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Star display helper for average rating
  const renderAverageStars = (avg: number) => {
    return (
      <div className="flex items-center gap-1 text-[#5C4529]">
        {[0, 1, 2, 3, 4].map((index) => {
          const fillRatio = Math.max(0, Math.min(1, avg - index));
          const fillPercentage = Math.round(fillRatio * 100);

          return (
            <div key={index} className="relative inline-block w-[15px] h-[15px]">
              {/* Background empty star */}
              <Star size={15} fill="#DCD1C2" strokeWidth={0} className="text-[#DCD1C2]" />
              {/* Foreground bronze star with width clip */}
              {fillPercentage > 0 && (
                <div
                  className="absolute top-0 left-0 h-full overflow-hidden"
                  style={{ width: `${fillPercentage}%` }}
                >
                  <Star size={15} fill="#5C4529" strokeWidth={0} className="text-[#5C4529]" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section className="w-full bg-[#E7DDD2] text-[#2C241E] pt-8 md:pt-12 pb-14 md:pb-20 font-sans select-text border-t border-[#D4C6B3]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* ========================================================= */}
          {/* LEFT COLUMN: Section Title, Narrative & Rating Card       */}
          {/* ========================================================= */}
          <div className="md:col-span-5 lg:col-span-4 xl:col-span-4 flex flex-col items-center md:items-start">
            {/* Eyebrow */}
            <span className="block text-[12px] sm:text-[13px] md:text-[11px] lg:text-[12px] uppercase tracking-[0.22em] text-[#8F7D6B] font-semibold md:font-medium font-sans mb-2.5 text-center md:text-left">
              CUSTOMER REVIEWS
            </span>

            {/* Main Section Headline */}
            <h2 className="font-serif text-[38px] sm:text-[44px] md:text-[46px] lg:text-[52px] text-[#1C1A17] leading-[1.06] tracking-tight mb-3.5 font-normal text-center md:text-left">
              Trusted by
              <br />
              Collectors
              <br />
              Worldwide.
            </h2>

            {/* Narrative Subtext */}
            <p className="text-[15px] sm:text-[16px] md:text-[13.5px] lg:text-[14px] leading-relaxed text-[#5C5045] font-sans max-w-[380px] sm:max-w-[420px] md:max-w-[340px] mb-7 text-center md:text-left mx-auto md:mx-0">
              From first-time buyers to seasoned collectors, our clients value the quality,
              accuracy and service that come with every timepiece.
            </p>

            {/* Overall Rating Summary Card */}
            <div className="w-full max-w-[420px] md:max-w-[360px] border border-[#D4C6B3] bg-[#EDE4D9]/60 rounded-none p-5 sm:p-6 shadow-xs mx-auto md:mx-0">
              {/* Score & Stars Row */}
              <div className="flex items-start justify-between pb-4 border-b border-[#DCD1C2]/80">
                <div>
                  <span
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    className="text-[44px] lg:text-[48px] leading-none text-[#1C1A17] font-normal block"
                  >
                    {summary.totalCount > 0 ? summary.averageRating.toFixed(1) : "0.0"}
                  </span>
                  <span className="text-[11px] text-[#7A6E62] block mt-1 font-sans">
                    out of 5
                  </span>
                </div>

                <div className="flex flex-col items-end">
                  {renderAverageStars(summary.averageRating)}
                  <span
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    className="text-[12px] text-[#7A6E62] mt-1.5"
                  >
                    Based on {summary.totalCount} {summary.totalCount === 1 ? "review" : "reviews"}
                  </span>
                </div>
              </div>

              {/* 5-Star Breakdown Bars */}
              <div className="space-y-2 mt-4 pt-1">
                {summary.starDistribution.map((row) => (
                  <div key={row.stars} className="flex items-center text-[11px] text-[#7A6E62] font-sans">
                    <span
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                      className="w-11 shrink-0 text-left"
                    >
                      {row.stars}
                    </span>
                    <div className="flex-1 h-[5px] bg-[#E7DDD2] rounded-none overflow-hidden mx-3">
                      <div
                        className="h-full bg-[#5C4529] rounded-none transition-all duration-500"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                    <span
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                      className="w-7 text-right shrink-0 text-[#2C241E] font-medium"
                    >
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN: Filter Tabs, Action Button & Review Cards   */}
          {/* ========================================================= */}
          <div className="md:col-span-7 lg:col-span-8 xl:col-span-8 flex flex-col justify-between">
            {/* Top Bar: 2 Clean Tabs + Write a Review Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#D4C6B3]/60 mb-5">
              {/* Filter Tabs: Exactly 2 Tabs */}
              <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => handleTabChange("all")}
                  className={`text-[13px] font-sans transition-colors cursor-pointer relative pb-1 whitespace-nowrap ${
                    activeTab === "all"
                      ? "text-[#1C1A17] font-semibold"
                      : "text-[#7A6E62] hover:text-[#1C1A17]"
                  }`}
                >
                  <span>All Reviews </span>
                  <span
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    className="font-normal"
                  >
                    ({summary.totalCount})
                  </span>
                  {activeTab === "all" && (
                    <span className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[#5C4529]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange("verified")}
                  className={`text-[13px] font-sans transition-colors cursor-pointer relative pb-1 whitespace-nowrap ${
                    activeTab === "verified"
                      ? "text-[#1C1A17] font-semibold"
                      : "text-[#7A6E62] hover:text-[#1C1A17]"
                  }`}
                >
                  <span>Verified Buyers </span>
                  <span
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    className="font-normal"
                  >
                    ({summary.verifiedCount})
                  </span>
                  {activeTab === "verified" && (
                    <span className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[#5C4529]" />
                  )}
                </button>
              </div>

              {/* Write a Review Button */}
              <button
                type="button"
                onClick={handleWriteReviewClick}
                className="bg-[#5C4529] hover:bg-[#47351F] active:bg-[#382917] text-white text-[12px] font-sans font-medium px-4 py-2.5 rounded-none flex items-center justify-center gap-2 transition-colors cursor-pointer tracking-wider uppercase shrink-0 shadow-xs"
              >
                <span>
                  {currentUser.existingReview ? "Edit Your Review" : "Write a Review"}
                </span>
                <ArrowRight size={13} strokeWidth={2} />
              </button>
            </div>

            {/* Dynamic Review Cards Stack */}
            <div className="space-y-4 mb-6">
              {isLoading ? (
                <div className="p-12 text-center border border-[#D4C6B3] bg-[#EDE4D9]/40 rounded-none flex flex-col items-center justify-center gap-3">
                  <Loader2 size={24} className="animate-spin text-[#5C4529]" />
                  <span className="text-xs text-[#7A6E62] uppercase tracking-wider font-sans">
                    Loading authenticated collector reviews...
                  </span>
                </div>
              ) : displayedReviews.length === 0 ? (
                <div className="p-10 text-center border border-[#D4C6B3] bg-[#EDE4D9]/50 rounded-none">
                  {summary.totalCount === 0 ? (
                    <div className="space-y-3">
                      <p className="text-[14px] text-[#4A3E32] font-sans max-w-md mx-auto leading-relaxed">
                        No collector reviews recorded for this reference yet. Be the first to
                        share your acquisition experience.
                      </p>
                      <button
                        type="button"
                        onClick={handleWriteReviewClick}
                        className="inline-flex items-center gap-1.5 text-xs text-[#5C4529] font-semibold uppercase tracking-wider hover:underline cursor-pointer"
                      >
                        <span>Share First Review</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  ) : (
                    <p className="text-[14px] text-[#4A3E32] font-sans max-w-md mx-auto leading-relaxed">
                      No verified buyer reviews recorded under this filter yet. All collector
                      feedback is available under All Reviews.
                    </p>
                  )}
                </div>
              ) : (
                displayedReviews.map((review) => (
                  <div
                    key={review._id}
                    className="border border-[#D4C6B3] bg-[#EDE4D9]/80 rounded-none p-5 sm:p-6 transition-all hover:border-[#BDB09F] shadow-2xs"
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        {/* Monogram Initial Avatar */}
                        <div className="w-9 h-9 rounded-full bg-[#D8CCBD] text-[#3D3328] font-sans font-medium flex items-center justify-center text-[13px] shrink-0 border border-[#CDC1B0]">
                          {getInitial(review.reviewerName)}
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-sans font-semibold text-[14px] text-[#1C1A17]">
                              {review.reviewerName}
                            </span>
                            {review.isVerifiedBuyer && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#5C4529] font-medium font-sans bg-[#E2D4C3] px-2 py-0.5 rounded-none border border-[#CDBEAC]">
                                <span className="w-3 h-3 rounded-full bg-[#5C4529] flex items-center justify-center text-white">
                                  <Check size={8} strokeWidth={3} />
                                </span>
                                Verified Buyer
                              </span>
                            )}
                          </div>
                          <span
                            style={{ fontFamily: "'Times New Roman', Times, serif" }}
                            className="text-[11.5px] text-[#9E9081] block mt-0.5"
                          >
                            {formatReviewDate(review.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Bronze Stars */}
                      <div className="flex items-center gap-0.5 text-[#5C4529]">
                        {[...Array(review.rating)].map((_, i) => (
                          <Star key={i} size={14} fill="#5C4529" strokeWidth={0} />
                        ))}
                      </div>
                    </div>

                    {/* Review Comment Body */}
                    <p className="text-[13.5px] lg:text-[14px] text-[#2E2720] font-sans leading-[1.6] my-3.5 whitespace-pre-line">
                      {review.comment}
                    </p>

                    {/* Metadata Tags Row */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#7A6E62] font-sans pt-1">
                      <span>
                        Condition:{" "}
                        <strong className="font-semibold text-[#1C1A17]">
                          {review.conditionRating || "Excellent"}
                        </strong>
                      </span>
                      <span className="text-[#CDC3B5]">|</span>
                      <span>
                        Delivery:{" "}
                        <strong className="font-semibold text-[#1C1A17]">
                          {review.deliveryRating || "On Time"}
                        </strong>
                      </span>
                      <span className="text-[#CDC3B5]">|</span>
                      <span>
                        Overall Experience:{" "}
                        <strong className="font-semibold text-[#1C1A17]">
                          {review.experienceRating || "Exceptional"}
                        </strong>
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Bottom Row: View All Reviews & Pagination Controls */}
            {filteredReviews.length > 0 && (
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setIsAllExpanded(!isAllExpanded)}
                  className="text-[11.5px] lg:text-[12px] uppercase tracking-widest text-[#4A3E32] font-semibold hover:text-[#1C1A17] flex items-center gap-1.5 transition-colors cursor-pointer group"
                >
                  <span>
                    {isAllExpanded ? "← Paginated View" : "View All Reviews →"}
                  </span>
                </button>

                {/* Page Counter & Navigation (Times New Roman Numerals) */}
                {!isAllExpanded && totalPages > 1 && (
                  <div className="flex items-center gap-2 text-[12px] font-sans font-medium text-[#4A3E32]">
                    <button
                      type="button"
                      aria-label="Previous page"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="w-7 h-7 rounded-none border border-[#CDC3B5] flex items-center justify-center text-[#4A3E32] hover:border-[#1C1A17] hover:bg-black/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    <span
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                      className="px-1 text-[13px] text-[#4A3E32]"
                    >
                      {page} / {totalPages}
                    </span>

                    <button
                      type="button"
                      aria-label="Next page"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="w-7 h-7 rounded-none border border-[#CDC3B5] flex items-center justify-center text-[#4A3E32] hover:border-[#1C1A17] hover:bg-black/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================= */}
      {/* INLINE EDITORIAL REVIEW COMPOSER MODAL (Zero-Red Policy)      */}
      {/* ============================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none p-6 sm:p-8 shadow-2xl relative max-h-[92vh] overflow-y-auto no-scrollbar">
            {/* Close Button */}
            <button
              type="button"
              onClick={closeModal}
              className="absolute top-5 right-5 text-[#7A6B5D] hover:text-[#2C241E] transition-colors p-1 cursor-pointer"
              aria-label="Close review dialog"
            >
              <X size={20} />
            </button>

            {/* Header */}
            <div className="mb-5 border-b border-[#DFCFC0] pb-4 pr-6">
              <span className="text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-[#8C7A6B] block mb-1">
                AUTHENTICATED COLLECTOR REVIEW
              </span>
              <h3 className="font-serif text-2xl sm:text-[26px] text-[#2C241E] font-normal tracking-tight">
                {currentUser.existingReview ? "Update Your Review" : "Share Your Experience"}
              </h3>
              <p className="text-xs text-[#6B5D50] font-sans mt-0.5">
                Acquisition review for {displayName}
              </p>
            </div>

            {/* Live Verified Buyer Indicator */}
            <div className="mb-5">
              {currentUser.isVerifiedBuyer ? (
                <div className="p-3 bg-[#E7DDD2] border border-[#5C4529]/30 text-[#5C4529] text-xs flex items-center gap-2.5 rounded-none">
                  <ShieldCheck size={16} className="shrink-0 text-[#5C4529]" />
                  <span className="leading-snug">
                    <strong>Verified Buyer Account:</strong> Our acquisition vault confirms your
                    verified purchase of this timepiece. Your review will display the bronze Verified
                    Buyer insignia.
                  </span>
                </div>
              ) : (
                <div className="p-3 bg-[#E7DDD2]/70 border border-[#D4C6B3] text-[#7A6B5D] text-xs flex items-center gap-2.5 rounded-none">
                  <Check size={14} className="shrink-0 text-[#7A6B5D]" />
                  <span className="leading-snug">
                    Authenticated Collector: <strong>{currentUser.reviewerName || "Collector"}</strong>.
                    Your review will be cataloged under your client profile.
                  </span>
                </div>
              )}
            </div>

            {/* Review Form */}
            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Star Rating Selector */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider font-medium text-[#7A6B5D] mb-2">
                  Overall Rating
                </label>
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-1.5"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const isFilled =
                        (hoverRating || modalRating) >= starVal;
                      return (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setModalRating(starVal)}
                          onMouseEnter={() => setHoverRating(starVal)}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                          aria-label={`${starVal} Star`}
                        >
                          <Star
                            size={22}
                            fill={isFilled ? "#5C4529" : "#DCD1C2"}
                            className={isFilled ? "text-[#5C4529]" : "text-[#DCD1C2]"}
                            strokeWidth={0}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    className="text-sm font-semibold text-[#5C4529]"
                  >
                    {modalRating === 5 && "5 - Exceptional"}
                    {modalRating === 4 && "4 - Very Good"}
                    {modalRating === 3 && "3 - Good"}
                    {modalRating === 2 && "2 - Fair"}
                    {modalRating === 1 && "1 - Poor"}
                  </span>
                </div>
              </div>

              {/* 3 Custom Luxury Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <LuxurySelect
                  label="Condition"
                  value={modalCondition}
                  options={CONDITION_OPTIONS}
                  onChange={(val) => setModalCondition(val)}
                  isOpen={openDropdown === "condition"}
                  onToggle={() =>
                    setOpenDropdown((prev) => (prev === "condition" ? null : "condition"))
                  }
                  onClose={() => setOpenDropdown(null)}
                />

                <LuxurySelect
                  label="Delivery"
                  value={modalDelivery}
                  options={DELIVERY_OPTIONS}
                  onChange={(val) => setModalDelivery(val)}
                  isOpen={openDropdown === "delivery"}
                  onToggle={() =>
                    setOpenDropdown((prev) => (prev === "delivery" ? null : "delivery"))
                  }
                  onClose={() => setOpenDropdown(null)}
                />

                <LuxurySelect
                  label="Experience"
                  value={modalExperience}
                  options={EXPERIENCE_OPTIONS}
                  onChange={(val) => setModalExperience(val)}
                  isOpen={openDropdown === "experience"}
                  onToggle={() =>
                    setOpenDropdown((prev) => (prev === "experience" ? null : "experience"))
                  }
                  onClose={() => setOpenDropdown(null)}
                />
              </div>

              {/* Review Text */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10.5px] uppercase tracking-wider font-medium text-[#7A6B5D]">
                    Detailed Review
                  </label>
                  <span
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    className="text-[11px] text-[#7A6B5D]"
                  >
                    {modalComment.length} / 1200
                  </span>
                </div>
                <textarea
                  value={modalComment}
                  onChange={(e) => setModalComment(e.target.value)}
                  maxLength={1200}
                  rows={4}
                  required
                  placeholder="Share details about the timepiece's condition, accuracy, wrist presence, and buying experience..."
                  className="w-full bg-[#FAF6F0] border border-[#D4C6B3] text-xs sm:text-[13px] text-[#2C241E] p-3 rounded-none outline-none focus:border-[#5C4529] resize-none leading-relaxed"
                />
              </div>

              {/* Error Notice (Strict Bronze Zero-Red Policy) */}
              {submitError && (
                <div className="p-3 bg-[#E7DDD2] border border-[#DFCFC0] text-xs text-[#5C4529] font-medium flex items-center gap-2 rounded-none">
                  <span className="font-serif text-sm font-bold">•</span>
                  <span>{submitError}</span>
                </div>
              )}

              {/* Success Notice */}
              {submitSuccess && (
                <div className="p-3 bg-[#E7DDD2] border border-[#5C4529]/40 text-xs text-[#5C4529] font-medium flex items-center gap-2 rounded-none">
                  <Check size={14} className="text-[#5C4529]" />
                  <span>Review recorded in our horology registry. Thank you.</span>
                </div>
              )}

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DFCFC0]">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 text-xs uppercase tracking-wider text-[#7A6B5D] hover:text-[#2C241E] transition-colors rounded-none cursor-pointer border border-[#D4C6B3] bg-transparent"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || submitSuccess}
                  className="bg-[#5C4529] hover:bg-[#47351F] active:bg-[#382917] text-white text-xs font-medium uppercase tracking-wider px-5 py-2.5 rounded-none flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Recording...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Review</span>
                      <ArrowRight size={13} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
