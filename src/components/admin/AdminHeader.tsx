"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Globe,
  Bell,
  ChevronDown,
  X,
  Watch,
  Package,
  Users,
  Mail,
  ShoppingCart,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";

interface SearchItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  meta?: string;
  image?: string;
  url: string;
}

interface SearchGroup {
  category: string;
  label: string;
  items: SearchItem[];
}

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
    });
  } catch {
    return "";
  }
}

export default function AdminHeader() {
  const router = useRouter();

  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchGroups, setSearchGroups] = useState<SearchGroup[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

  // Notification State
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);

  // Authenticated Admin User & Profile State
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
    role: "super_admin" | "staff_admin";
    permissions: string[];
  } | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Current Date display
  const [currentDateString, setCurrentDateString] = useState("");

  // Refs for click outside
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Flattened items list for arrow navigation
  const flattenedItems = searchGroups.flatMap((g) => g.items);

  // Format today's date
  useEffect(() => {
    const now = new Date();
    const dateFormatted = now.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    setCurrentDateString(dateFormatted);
  }, []);

  // Global Keyboard Shortcut: ⌘K or Ctrl+K to open & focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Fetch Authenticated Admin User
  useEffect(() => {
    fetch("/api/admin/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch((err) => console.error("AdminHeader me error:", err));
  }, []);

  // Click Outside to close Dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(e.target as Node)
      ) {
        setIsNotificationsOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  // Debounced search query handler
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchGroups([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        if (data?.success && Array.isArray(data.groups)) {
          setSearchGroups(data.groups);
          setHighlightedIndex(0);
        } else {
          setSearchGroups([]);
        }
      } catch (err) {
        console.error("Search fetch error:", err);
        setSearchGroups([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/notifications?scope=recent&t=${Date.now()}`);
      if (!res.ok) return;
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) return;
      const data = await res.json();
      if (data?.success) {
        setNotifications(data.items || []);
        setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    }
  }, []);

  // Poll notifications every 20 seconds & on focus
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 20000);

    const onFocus = () => {
      fetchNotifications();
    };
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchNotifications]);

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      setNotifications((prev) => prev.map((item) => ({ ...item, isUnread: false })));
      setUnreadCount(0);

      await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  // Mark single notification as read & navigate
  const handleNotificationClick = async (item: NotificationItem) => {
    try {
      if (item.isUnread) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isUnread: false } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));

        await fetch("/api/admin/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_read", id: item.id }),
        });
      }
    } catch (err) {
      console.error("Mark read error:", err);
    } finally {
      setIsNotificationsOpen(false);
      router.push(item.url);
    }
  };

  // Unified search navigation handler
  const navigateToSearchItem = (url: string) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    searchInputRef.current?.blur();
    router.push(url);
  };

  // Search input keydown handler
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsSearchOpen(false);
      searchInputRef.current?.blur();
      return;
    }

    if (flattenedItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % flattenedItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex(
        (prev) => (prev - 1 + flattenedItems.length) % flattenedItems.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = flattenedItems[highlightedIndex] || flattenedItems[0];
      if (target) {
        navigateToSearchItem(target.url);
      }
    }
  };

  // Category Icon Resolver
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "timepieces":
        return <Watch className="w-3.5 h-3.5 text-[#5C4529]" />;
      case "orders":
        return <Package className="w-3.5 h-3.5 text-[#5C4529]" />;
      case "users":
        return <Users className="w-3.5 h-3.5 text-[#5C4529]" />;
      case "inquiries":
        return <Mail className="w-3.5 h-3.5 text-[#5C4529]" />;
      case "abandoned":
        return <ShoppingCart className="w-3.5 h-3.5 text-[#5C4529]" />;
      case "insights":
        return <BookOpen className="w-3.5 h-3.5 text-[#5C4529]" />;
      default:
        return <Search className="w-3.5 h-3.5 text-[#5C4529]" />;
    }
  };

  return (
    <header className="h-16 px-5 sm:px-6 lg:px-8 border-b border-[#5C4529]/20 bg-[#EFE8DD]/90 backdrop-blur-md flex items-center justify-between sticky top-0 z-40 shrink-0 shadow-[0_2px_10px_rgba(44,36,30,0.03)] pl-14 md:pl-6 lg:pl-8">
      {/* ===================================================================== */}
      {/* LEFT: UNIVERSAL LIVE COMMAND SEARCH BAR (⌘K)                          */}
      {/* ===================================================================== */}
      <div ref={searchContainerRef} className="relative w-full max-w-[460px]">
        <div
          className={`flex items-center gap-2.5 bg-[#FAF6F0] border transition-colors rounded-none px-3.5 py-2 w-full shadow-2xs ${
            isSearchOpen
              ? "border-[#5C4529] ring-1 ring-[#5C4529]/25"
              : "border-[#5C4529]/25 hover:border-[#5C4529]/50"
          }`}
        >
          <Search size={14} className="text-[#5C4529] shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search reference, client, order, or inquiry..."
            className="w-full bg-transparent text-xs text-[#2C241E] placeholder-[#7A6C5E] focus:outline-none font-sans"
          />

          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSearchGroups([]);
              }}
              className="text-[#7A6C5E] hover:text-[#2C241E] p-0.5"
            >
              <X size={13} />
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-1 shrink-0 select-none">
              <span className="bg-[#EFE8DD] text-[10px] text-[#5C4529] font-medium px-1.5 py-0.5 rounded-none border border-[#5C4529]/20 font-mono">
                ⌘K
              </span>
            </div>
          )}
        </div>

        {/* 21st.dev-Inspired Live Command Dropdown Panel */}
        <AnimatePresence>
          {isSearchOpen && searchQuery.trim().length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16, ease: [0.25, 0.1, 0.25, 1.0] }}
              className="absolute left-0 right-0 top-full mt-2 bg-[#EFE8DD] border border-[#5C4529]/25 shadow-2xl z-50 rounded-none overflow-hidden max-h-[460px] flex flex-col luxury-scrollbar overflow-y-auto"
            >
              {isSearching ? (
                <div className="py-8 text-center text-xs text-[#7A6C5E] flex items-center justify-center gap-2 font-sans">
                  <div className="w-3.5 h-3.5 border-2 border-[#5C4529] border-t-transparent rounded-full animate-spin" />
                  <span>Scanning Maison Archives & Orders...</span>
                </div>
              ) : searchGroups.length === 0 ? (
                <div className="py-8 px-6 text-center text-xs text-[#7A6C5E]">
                  <p className="font-serif text-[#2C241E] text-sm uppercase tracking-wide">
                    No Archives Found
                  </p>
                  <p className="mt-1 font-sans text-[11px] text-[#5A4D41]">
                    No references, orders, or clients match &quot;{searchQuery}&quot;
                  </p>
                </div>
              ) : (
                <div className="py-2 divide-y divide-[#5C4529]/15">
                  {searchGroups.map((group) => (
                    <div key={group.category} className="py-1.5">
                      {/* Group Header */}
                      <div className="px-4 py-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] font-semibold text-[#5C4529] bg-[#EFE8DD]/70">
                        <span className="flex items-center gap-1.5">
                          {getCategoryIcon(group.category)}
                          {group.label}
                        </span>
                        <span className="font-times text-xs text-[#7A6C5E]">
                          {group.items.length}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="space-y-0.5 mt-0.5">
                        {group.items.map((item) => {
                          const itemGlobalIndex = flattenedItems.findIndex(
                            (fi) => fi.id === item.id
                          );
                          const isHighlighted = itemGlobalIndex === highlightedIndex;

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                navigateToSearchItem(item.url);
                              }}
                              onClick={(e) => {
                                e.preventDefault();
                                navigateToSearchItem(item.url);
                              }}
                              onMouseEnter={() => setHighlightedIndex(itemGlobalIndex)}
                              className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer rounded-none border-l-2 ${
                                isHighlighted
                                  ? "bg-[#E7DDD2] border-[#5C4529]"
                                  : "border-transparent hover:bg-[#E7DDD2]/70"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {item.image ? (
                                  <div className="w-8 h-8 rounded-none border border-[#5C4529]/20 overflow-hidden relative shrink-0 bg-[#FAF6F0]">
                                    <img
                                      src={item.image}
                                      alt={item.title}
                                      className="w-full h-full object-cover object-center"
                                    />
                                  </div>
                                ) : (
                                  <div className="w-8 h-8 rounded-none border border-[#5C4529]/20 flex items-center justify-center bg-[#FAF6F0] shrink-0 text-[#5C4529]">
                                    {getCategoryIcon(group.category)}
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#2C241E] truncate font-sans">
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[#5A4D41] truncate font-sans">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {item.badge && (
                                  <span className="font-times text-xs font-semibold text-[#5C4529] px-2 py-0.5 bg-[#FAF6F0] border border-[#5C4529]/20 rounded-none whitespace-nowrap">
                                    {item.badge === "₹0" ? (item.meta === "SOLD" ? "ARCHIVE" : "POA") : item.badge}
                                  </span>
                                )}
                                {item.meta && (
                                  <span className="text-[10px] uppercase tracking-wider text-[#7A6C5E] font-medium font-sans hidden sm:inline-block">
                                    {item.meta}
                                  </span>
                                )}
                                <ArrowRight
                                  size={13}
                                  className={`transition-transform text-[#5C4529] ${
                                    isHighlighted ? "translate-x-1" : "opacity-0"
                                  }`}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Bottom Quick Keyboard Hint */}
              <div className="px-4 py-2 border-t border-[#5C4529]/20 bg-[#FAF6F0] flex items-center justify-between text-[10px] text-[#7A6C5E]">
                <span>
                  Use <kbd className="font-mono bg-[#EFE8DD] px-1 border border-[#5C4529]/20">↑</kbd> <kbd className="font-mono bg-[#EFE8DD] px-1 border border-[#5C4529]/20">↓</kbd> to navigate
                </span>
                <span>
                  Press <kbd className="font-mono bg-[#EFE8DD] px-1 border border-[#5C4529]/20">ENTER</kbd> to open
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ===================================================================== */}
      {/* RIGHT: NOTIFICATIONS BELL, DATE & EXECUTIVE IDENTITY                  */}
      {/* ===================================================================== */}
      <div className="flex items-center gap-3.5 sm:gap-5 pl-4">
        {/* Globe / Locale Indicator */}
        <button
          type="button"
          className="hidden xl:flex items-center gap-1.5 text-xs text-[#7A6C5E] hover:text-[#5C4529] transition-colors"
          title="Maison Region: Mumbai • Global"
        >
          <Globe size={15} />
        </button>

        {/* Dynamic Today Date Stamp */}
        {currentDateString && (
          <span className="hidden sm:inline-block font-times text-xs text-[#5C4529] font-medium tracking-wide whitespace-nowrap">
            {currentDateString}
          </span>
        )}

        {/* Executive Notification Bell Cluster */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotificationsOpen((prev) => !prev);
              if (!isNotificationsOpen) {
                fetchNotifications();
              }
            }}
            className={`relative p-2 text-[#7A6C5E] hover:text-[#2C241E] transition-colors rounded-none border border-transparent ${
              isNotificationsOpen ? "bg-[#FAF6F0] border-[#5C4529]/25 text-[#2C241E]" : ""
            }`}
            aria-label="Executive Notifications"
          >
            <Bell size={17} className="transition-transform" />

            {/* Strict ZERO-RED Real Dynamic Numeric Counter Badge */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#5C4529] text-[#FAF6F0] font-times text-[10px] font-bold min-w-[17px] h-[17px] px-1 inline-flex items-center justify-center rounded-none shadow-xs border border-[#FAF6F0] leading-none">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* 21st.dev-Inspired Animated Notification Popover */}
          <AnimatePresence>
            {isNotificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1.0] }}
                onWheel={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-[#EFE8DD] border border-[#5C4529]/25 shadow-2xl z-50 rounded-none overflow-hidden flex flex-col"
              >
                {/* Popover Header */}
                <div className="bg-[#FAF6F0] px-4 py-3 border-b border-[#5C4529]/20 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[#2C241E] font-sans">
                      Executive Activity
                    </span>
                    {unreadCount > 0 && (
                      <span className="bg-[#5C4529] text-[#FAF6F0] font-times text-[11px] font-bold px-1.5 py-0.5 rounded-none">
                        {unreadCount} UNREAD
                      </span>
                    )}
                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[10px] uppercase tracking-wider text-[#5C4529] hover:text-[#2C241E] font-semibold transition-colors cursor-pointer"
                    >
                      Mark All Read
                    </button>
                  )}
                </div>

                {/* Popover Body: Scrollable Staggered Feed with Scroll-Hijack Prevention */}
                <div
                  data-lenis-prevent
                  onWheel={(e) => e.stopPropagation()}
                  onTouchMove={(e) => e.stopPropagation()}
                  className="max-h-[380px] overflow-y-auto overscroll-contain luxury-scrollbar divide-y divide-[#5C4529]/15"
                >
                  {notifications.length === 0 ? (
                    <div className="py-12 px-6 text-center text-[#7A6C5E]">
                      <CheckCircle2 className="w-6 h-6 text-[#5C4529] mx-auto mb-2 opacity-70" />
                      <p className="font-serif text-[#2C241E] text-xs uppercase tracking-wider">
                        All Inquiries &amp; Orders Clear
                      </p>
                      <p className="mt-1 font-sans text-[11px] text-[#5A4D41]">
                        No activity in the past 48 hours.
                      </p>
                      <Link
                        href="/admin/notifications?tab=archive"
                        onClick={() => setIsNotificationsOpen(false)}
                        className="inline-block mt-3 px-3 py-1.5 bg-[#FAF6F0] border border-[#5C4529]/25 text-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-[10px] uppercase tracking-wider font-semibold transition-colors"
                      >
                        View Archived Activity (&gt; 48h) &rarr;
                      </Link>
                    </div>
                  ) : (
                    notifications.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.02, duration: 0.15 }}
                        onClick={() => handleNotificationClick(item)}
                        className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 text-left relative ${
                          item.isUnread
                            ? "bg-[#FAF6F0]/90 hover:bg-[#FAF6F0]"
                            : "bg-[#EFE8DD] hover:bg-[#E7DDD2]"
                        }`}
                      >
                        {/* Bronze Unread Indicator Dot */}
                        {item.isUnread && (
                          <span
                            className="w-1.5 h-1.5 bg-[#5C4529] rounded-none absolute top-4 left-1.5"
                            title="Unread Activity"
                          />
                        )}

                        {/* Category Icon Badge */}
                        <div className="w-8 h-8 rounded-none border border-[#5C4529]/20 bg-[#FAF6F0] flex items-center justify-center shrink-0 mt-0.5 text-[#5C4529]">
                          {item.category === "order" ? (
                            <Package className="w-4 h-4" />
                          ) : item.category === "abandoned" ? (
                            <ShoppingCart className="w-4 h-4" />
                          ) : item.category === "inquiry" ? (
                            <Mail className="w-4 h-4" />
                          ) : (
                            <Users className="w-4 h-4" />
                          )}
                        </div>

                        {/* Activity Copy */}
                        <div className="flex-1 min-w-0 pr-1">
                          <p
                            className={`text-xs leading-snug truncate font-sans ${
                              item.isUnread
                                ? "text-[#2C241E] font-semibold"
                                : "text-[#4A3E34] font-medium"
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#5A4D41] truncate mt-0.5 font-sans leading-tight">
                            {item.subtitle}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <span className="font-times text-[10px] text-[#7A6C5E] font-medium flex items-center gap-1">
                              <Clock size={11} className="text-[#5C4529]" />
                              {formatRelativeTime(item.timestamp)}
                            </span>
                            {(item.status === "awaiting_payment" || item.status === "pending") && (
                              <span className="text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0.5 bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/30 rounded-none">
                                Awaiting Transfer
                              </span>
                            )}
                            {(item.status === "captured" || item.status === "paid") && (
                              <span className="text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0.5 bg-[#2F6B3D]/10 text-[#2F6B3D] border border-[#2F6B3D]/30 rounded-none">
                                Captured
                              </span>
                            )}
                            {item.meta && (
                              <span className="font-times text-[10px] text-[#5C4529] font-semibold border-l border-[#5C4529]/20 pl-2">
                                {item.meta}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Forward Arrow */}
                        <div className="shrink-0 self-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <ArrowRight size={13} className="text-[#5C4529]" />
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>

                {/* Popover Footer with Dedicated Archive Link */}
                <div className="bg-[#FAF6F0] p-3 border-t border-[#5C4529]/20 flex flex-col sm:flex-row items-center justify-between gap-2">
                  <Link
                    href="/admin/notifications?tab=archive"
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-[10px] uppercase tracking-[0.16em] text-[#5C4529] hover:text-[#2C241E] font-semibold font-sans inline-flex items-center gap-1 transition-colors"
                  >
                    <span>View Archived Activity (&gt; 48h) &rarr;</span>
                  </Link>
                  <Link
                    href="/admin/notifications"
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-[10px] uppercase tracking-[0.16em] text-[#7A6C5E] hover:text-[#2C241E] font-medium font-sans inline-flex items-center gap-1 transition-colors"
                  >
                    <span>All Notifications &rarr;</span>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Vertical Hairline Divider */}
        <div className="h-7 w-[1px] bg-[#5C4529]/20 hidden sm:block" />

        {/* Admin Identity with Working Sign Out Dropdown */}
        <div ref={profileRef} className="relative">
          <div
            onClick={() => setIsProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 cursor-pointer group select-none"
          >
            <div className="text-left">
              <span className="text-xs font-semibold text-[#2C241E] leading-none block group-hover:text-[#5C4529] transition-colors font-sans">
                {currentUser?.name || "Nafis Ansari"}
              </span>
              <span className="text-[10px] text-[#7A6C5E] block mt-0.5 font-medium leading-none font-sans uppercase tracking-wider">
                {currentUser?.role === "super_admin" ? "SUPER ADMIN" : "STAFF ADMIN"}
              </span>
            </div>
            <ChevronDown
              size={13}
              className={`text-[#7A6C5E] group-hover:text-[#2C241E] transition-transform ${
                isProfileOpen ? "rotate-180 text-[#5C4529]" : ""
              }`}
            />
          </div>

          {/* Profile Dropdown */}
          <AnimatePresence>
            {isProfileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.15, ease: [0.25, 0.1, 0.25, 1.0] }}
                className="absolute right-0 top-full mt-2 w-64 bg-[#EFE8DD] border border-[#5C4529]/25 shadow-2xl z-50 rounded-none overflow-hidden"
              >
                <div className="p-3.5 bg-[#FAF6F0] border-b border-[#5C4529]/20">
                  <span className="text-xs font-semibold text-[#2C241E] block font-sans">
                    {currentUser?.name || "Nafis Ansari"}
                  </span>
                  <span className="text-[11px] text-[#7A6C5E] font-mono block truncate">
                    {currentUser?.email || "horologe.eaz@gmail.com"}
                  </span>
                  <span className="inline-block mt-1 text-[9.5px] uppercase font-bold tracking-wider px-1.5 py-0.2 bg-[#5C4529] text-[#FAF6F0] rounded-none">
                    {currentUser?.role === "super_admin" ? "SUPER ADMIN" : "STAFF ADMIN"}
                  </span>
                </div>

                <div className="p-1 divide-y divide-[#5C4529]/15">
                  <Link
                    href="/admin/settings"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2 text-xs text-[#2C241E] hover:bg-[#E7DDD2] transition-colors"
                  >
                    <span>Maison Settings</span>
                    <span className="text-[10px] text-[#5C4529] uppercase tracking-wider font-semibold">
                      Manage &rarr;
                    </span>
                  </Link>
                  <Link
                    href="/admin/notifications"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2 text-xs text-[#2C241E] hover:bg-[#E7DDD2] transition-colors"
                  >
                    <span>Activity &amp; Notifications</span>
                    <span className="text-[10px] text-[#7A6C5E] uppercase tracking-wider font-mono">
                      Audit
                    </span>
                  </Link>
                </div>

                <div className="p-2 border-t border-[#5C4529]/20 bg-[#FAF6F0]">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full text-center px-3 py-2 bg-[#2C241E] hover:bg-[#47341D] text-[#FAF6F0] text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer rounded-none"
                  >
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

