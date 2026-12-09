"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Package,
  ShoppingCart,
  Mail,
  Users,
  RefreshCw,
  Clock,
  ArrowRight,
  Filter,
  Calendar,
  Layers,
  ArrowUpRight,
} from "lucide-react";

interface NotificationItem {
  id: string;
  category: "order" | "abandoned" | "inquiry" | "user";
  status?: "awaiting_payment" | "pending" | "captured" | "paid" | "failed";
  title: string;
  subtitle: string;
  meta?: string;
  url: string;
  timestamp: string;
  isUnread: boolean;
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay === 1) return "Yesterday";
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function formatFullDateTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

function NotificationsDeskContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab") === "archive" ? "archive" : "recent";
  const [activeTab, setActiveTab] = useState<"recent" | "archive">(tabParam);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [recentCount, setRecentCount] = useState<number>(0);
  const [archiveCount, setArchiveCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Sync tab with URL
  useEffect(() => {
    const currentTab = searchParams.get("tab") === "archive" ? "archive" : "recent";
    setActiveTab(currentTab);
  }, [searchParams]);

  const handleTabChange = (newTab: "recent" | "archive") => {
    setActiveTab(newTab);
    const params = new URLSearchParams(window.location.search);
    if (newTab === "archive") {
      params.set("tab", "archive");
    } else {
      params.delete("tab");
    }
    router.replace(`/admin/notifications?${params.toString()}`);
  };

  // Fetch notifications
  const fetchDeskData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      // 1. Fetch current tab notifications with category filter
      const res = await fetch(
        `/api/admin/notifications?scope=${activeTab}&category=${activeCategory}&t=${Date.now()}`
      );
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        if (data?.success) {
          setItems(data.items || []);
          if (activeTab === "recent") {
            setUnreadCount(data.unreadCount || 0);
            setRecentCount(data.totalCount || 0);
          } else {
            setArchiveCount(data.totalCount || 0);
          }
        }
      }

      // 2. Fetch stats for the opposite tab if needed
      const oppScope = activeTab === "recent" ? "archive" : "recent";
      const oppRes = await fetch(
        `/api/admin/notifications?scope=${oppScope}&category=all&t=${Date.now()}`
      );
      if (oppRes.ok && oppRes.headers.get("content-type")?.includes("application/json")) {
        const oppData = await oppRes.json();
        if (oppData?.success) {
          if (oppScope === "recent") {
            setUnreadCount(oppData.unreadCount || 0);
            setRecentCount(oppData.totalCount || 0);
          } else {
            setArchiveCount(oppData.totalCount || 0);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [activeTab, activeCategory]);

  useEffect(() => {
    fetchDeskData();
  }, [fetchDeskData]);

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      setItems((prev) => prev.map((item) => ({ ...item, isUnread: false })));
      setUnreadCount(0);

      await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
    } catch (err) {
      console.error("Mark all read error:", err);
    }
  };

  // Mark item as read and route
  const handleItemClick = async (item: NotificationItem) => {
    if (item.isUnread) {
      try {
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isUnread: false } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));

        await fetch("/api/admin/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_read", id: item.id }),
        });
      } catch (err) {
        console.error("Mark read error:", err);
      }
    }
    router.push(item.url);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "order":
        return <Package className="w-4 h-4 text-[#5C4529]" />;
      case "abandoned":
        return <ShoppingCart className="w-4 h-4 text-[#5C4529]" />;
      case "inquiry":
        return <Mail className="w-4 h-4 text-[#5C4529]" />;
      case "user":
        return <Users className="w-4 h-4 text-[#5C4529]" />;
      default:
        return <Bell className="w-4 h-4 text-[#5C4529]" />;
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      {/* ===================================================================== */}
      {/* HEADER SECTION                                                        */}
      {/* ===================================================================== */}
      <div className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-8 rounded-none shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#5C4529] font-semibold">
            <Layers className="w-3.5 h-3.5" />
            <span>Maison Command • Executive Audit Desk</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#2C241E] font-semibold mt-1 tracking-tight uppercase">
            Activity &amp; Notification Archive
          </h1>
          <p className="text-xs sm:text-sm text-[#7A6C5E] mt-1.5 max-w-2xl leading-relaxed">
            Real-time activity tracking within a strict 48-hour live window, paired with an immutable historical archive of completed payments, mid-checkout drops, inquiries, and client registrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={fetchDeskData}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 bg-[#EFE8DD] hover:bg-[#E7DDD2] text-[#2C241E] border border-[#DFCFC0] px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* EXECUTIVE SPECIFICATION STRIP (3 STATS)                               */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Stat 1: Active Activity */}
        <div className="p-5 border border-[#DFCFC0] bg-[#FAF6F0] rounded-none">
          <span className="text-[11px] uppercase tracking-widest text-[#7A6C5E] font-medium block">
            Active Alerts (0–48 Hours)
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="font-times text-3xl sm:text-4xl text-[#2C241E] font-semibold">
              {recentCount}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#5C4529] font-medium bg-[#EFE8DD] px-2 py-0.5 rounded-none border border-[#DFCFC0]">
              Bell Sync
            </span>
          </div>
          <span className="text-[10px] text-[#7A6C5E] mt-2 block font-mono">
            Automatically expires past 48h
          </span>
        </div>

        {/* Stat 2: Archived Records */}
        <div className="p-5 border border-[#DFCFC0] bg-[#FAF6F0] rounded-none">
          <span className="text-[11px] uppercase tracking-widest text-[#7A6C5E] font-medium block">
            Archived Audit Log (&gt; 2 Days)
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="font-times text-3xl sm:text-4xl text-[#2C241E] font-semibold">
              {archiveCount}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#7A6C5E] font-medium bg-[#EFE8DD] px-2 py-0.5 rounded-none border border-[#DFCFC0]">
              90-Day Window
            </span>
          </div>
          <span className="text-[10px] text-[#7A6C5E] mt-2 block font-mono">
            Persisted for operational audits
          </span>
        </div>

        {/* Stat 3: Unread Actionable Alerts */}
        <div className="p-5 border border-[#DFCFC0] bg-[#FAF6F0] rounded-none">
          <span className="text-[11px] uppercase tracking-widest text-[#7A6C5E] font-medium block">
            Unread Notifications
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="font-times text-3xl sm:text-4xl text-[#5C4529] font-semibold">
              {unreadCount}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#FAF6F0] bg-[#5C4529] px-2 py-0.5 rounded-none font-semibold">
              Needs Review
            </span>
          </div>
          <span className="text-[10px] text-[#7A6C5E] mt-2 block font-mono">
            Directly controls header badge
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MAIN ACTIVITY CARD: TABS + FILTERS + LIST                             */}
      {/* ===================================================================== */}
      <div className="border border-[#DFCFC0] bg-[#FAF6F0] rounded-none shadow-xs overflow-hidden">
        {/* Tabs Row */}
        <div className="border-b border-[#DFCFC0] bg-[#EFE8DD] flex flex-wrap items-center justify-between px-4 sm:px-6 pt-3 gap-3">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => handleTabChange("recent")}
              className={`px-4 sm:px-6 py-3 text-xs uppercase tracking-[0.18em] font-semibold transition-all border-b-2 rounded-none cursor-pointer flex items-center gap-2 ${
                activeTab === "recent"
                  ? "border-[#5C4529] bg-[#FAF6F0] text-[#2C241E] shadow-2xs"
                  : "border-transparent text-[#7A6C5E] hover:text-[#2C241E]"
              }`}
            >
              <span>Active (Last 48 Hours)</span>
              {recentCount > 0 && (
                <span className="font-times text-xs font-bold px-1.5 py-0.2 bg-[#5C4529] text-[#FAF6F0] rounded-none">
                  {recentCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("archive")}
              className={`px-4 sm:px-6 py-3 text-xs uppercase tracking-[0.18em] font-semibold transition-all border-b-2 rounded-none cursor-pointer flex items-center gap-2 ${
                activeTab === "archive"
                  ? "border-[#5C4529] bg-[#FAF6F0] text-[#2C241E] shadow-2xs"
                  : "border-transparent text-[#7A6C5E] hover:text-[#2C241E]"
              }`}
            >
              <span>Archived (&gt; 2 Days)</span>
              {archiveCount > 0 && (
                <span className="font-times text-xs font-bold px-1.5 py-0.2 bg-[#EFE8DD] text-[#7A6C5E] border border-[#DFCFC0] rounded-none">
                  {archiveCount}
                </span>
              )}
            </button>
          </div>

          <div className="text-[11px] text-[#7A6C5E] font-medium hidden sm:block pb-3">
            {activeTab === "recent" ? (
              <span className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#5C4529]" />
                Events strictly within the past 48 hours
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#5C4529]" />
                Events older than 48 hours (Historical Archive)
              </span>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="p-4 sm:p-5 border-b border-[#DFCFC0] bg-[#FAF6F0] flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-[#7A6C5E] font-semibold flex items-center gap-1.5 mr-2">
            <Filter className="w-3.5 h-3.5 text-[#5C4529]" />
            Filter Stream:
          </span>

          {[
            { key: "all", label: "All Activities" },
            { key: "order", label: "Orders & Payments" },
            { key: "abandoned", label: "Mid-Checkout Drops" },
            { key: "inquiry", label: "Concierge Inquiries" },
            { key: "user", label: "New Clients" },
          ].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className={`px-3 py-1.5 text-xs uppercase tracking-wider font-medium transition-all rounded-none border cursor-pointer ${
                activeCategory === cat.key
                  ? "bg-[#2C241E] text-[#FAF6F0] border-[#2C241E]"
                  : "bg-[#EFE8DD] text-[#7A6C5E] border-[#DFCFC0] hover:border-[#5C4529] hover:text-[#2C241E]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Notifications Table / List */}
        <div className="divide-y divide-[#DFCFC0]">
          {isLoading ? (
            <div className="py-20 text-center text-xs text-[#7A6C5E] flex flex-col items-center justify-center gap-3">
              <div className="w-5 h-5 border-2 border-[#5C4529] border-t-transparent rounded-full animate-spin" />
              <span>Querying MongoDB notifications archive...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-24 px-6 text-center text-[#7A6C5E]">
              <CheckCircle2 className="w-8 h-8 text-[#5C4529] mx-auto mb-3 opacity-70" />
              <h3 className="font-serif text-[#2C241E] text-base uppercase tracking-wider">
                {activeTab === "recent"
                  ? "No Activity in the Past 48 Hours"
                  : "No Archived Events Matching Filter"}
              </h3>
              <p className="mt-1.5 text-xs text-[#5A4D41] max-w-md mx-auto leading-relaxed">
                {activeTab === "recent"
                  ? "All customer orders, mid-checkout drops, inquiries, and client sign-ups older than 48 hours have been safely migrated to the archive."
                  : "No historical records found for this category window."}
              </p>
              {activeTab === "recent" && (
                <button
                  type="button"
                  onClick={() => handleTabChange("archive")}
                  className="inline-block mt-4 px-5 py-2.5 bg-[#5C4529] text-[#FAF6F0] hover:bg-[#47341D] text-xs uppercase tracking-wider font-semibold transition-colors rounded-none"
                >
                  View Archived Activity (&gt; 48H) &rarr;
                </button>
              )}
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`p-4 sm:p-5 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 group ${
                  item.isUnread
                    ? "bg-[#FAF6F0] border-l-4 border-l-[#5C4529]"
                    : "bg-[#FAF6F0] hover:bg-[#EFE8DD] border-l-4 border-l-transparent"
                }`}
              >
                {/* Left: Category Icon + Title + Subtitle */}
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-none border border-[#DFCFC0] bg-[#EFE8DD] flex items-center justify-center shrink-0 mt-0.5 text-[#5C4529] group-hover:border-[#5C4529] transition-colors">
                    {getCategoryIcon(item.category)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs uppercase tracking-widest text-[#5C4529] font-bold">
                        {item.category === "order"
                          ? "Order & Payment"
                          : item.category === "abandoned"
                          ? "Mid-Checkout Drop"
                          : item.category === "inquiry"
                          ? "Concierge Inquiry"
                          : "New Client"}
                      </span>
                      {(item.status === "awaiting_payment" || item.status === "pending") && (
                        <span className="bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/40 text-[10px] font-semibold px-2 py-0.2 uppercase tracking-wider rounded-none">
                          Awaiting Payment (24h)
                        </span>
                      )}
                      {(item.status === "captured" || item.status === "paid") && (
                        <span className="bg-[#2F6B3D]/10 text-[#2F6B3D] border border-[#2F6B3D]/30 text-[10px] font-semibold px-2 py-0.2 uppercase tracking-wider rounded-none">
                          Payment Captured
                        </span>
                      )}
                      {item.isUnread && (
                        <span className="bg-[#5C4529] text-[#FAF6F0] text-[10px] font-bold px-1.5 py-0.2 uppercase tracking-wider">
                          New
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm sm:text-base font-semibold text-[#2C241E] mt-0.5 leading-snug group-hover:text-[#5C4529] transition-colors">
                      {item.title}
                    </h4>

                    <p className="text-xs text-[#5A4D41] mt-0.5 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                {/* Right: Timestamp + Metadata + Action Link */}
                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pl-14 md:pl-0 border-t md:border-t-0 border-[#DFCFC0]/60 pt-3 md:pt-0">
                  <div className="text-left md:text-right">
                    <span className="font-times text-xs sm:text-sm text-[#2C241E] font-medium block">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                    <span className="font-times text-[11px] text-[#7A6C5E] block font-normal">
                      {formatFullDateTime(item.timestamp)}
                    </span>
                  </div>

                  {item.meta && (
                    <span className="font-times text-xs font-semibold text-[#5C4529] px-2.5 py-1 bg-[#EFE8DD] border border-[#DFCFC0] rounded-none whitespace-nowrap">
                      {item.meta}
                    </span>
                  )}

                  <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#5C4529] group-hover:text-[#2C241E] transition-colors">
                    <span className="hidden lg:inline">Inspect</span>
                    <ArrowUpRight size={15} />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Audit Summary */}
        <div className="p-4 border-t border-[#DFCFC0] bg-[#EFE8DD] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7A6C5E]">
          <span>
            Displaying {items.length} records in {activeTab === "recent" ? "Active (0–48h)" : "Archived (> 2 Days)"}
          </span>
          <span className="font-mono text-[11px]">
            Hostinger KVM2 VPS Production • MongoDB Streamed
          </span>
        </div>
      </div>
    </div>
  );
}

export default function AdminNotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-[#7A6C5E] font-sans">
          Loading Executive Notifications Desk...
        </div>
      }
    >
      <NotificationsDeskContent />
    </Suspense>
  );
}

