"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ExternalLink,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  UserCheck,
  Users,
} from "lucide-react";

interface ActiveSessionRow {
  sessionId: string;
  isAuthenticated: boolean;
  displayName: string;
  userEmail: string;
  currentPath: string;
  deviceType: "Desktop" | "Mobile" | "Tablet";
  secondsAgo: number;
}

interface LiveTrafficSnapshot {
  totalOnline: number;
  loggedInCount: number;
  guestCount: number;
  activeSessions: ActiveSessionRow[];
  checkedAt?: string;
}

function DeviceIcon({ type }: { type: "Desktop" | "Mobile" | "Tablet" }) {
  if (type === "Mobile") return <Smartphone size={13} className="text-[#7A6C5E] shrink-0" />;
  if (type === "Tablet") return <Tablet size={13} className="text-[#7A6C5E] shrink-0" />;
  return <Monitor size={13} className="text-[#7A6C5E] shrink-0" />;
}

export default function LiveTrafficCard() {
  const [traffic, setTraffic] = useState<LiveTrafficSnapshot>({
    totalOnline: 0,
    loggedInCount: 0,
    guestCount: 0,
    activeSessions: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTraffic = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/admin/live-traffic?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return;
      const data = await res.json();
      if (data.success) {
        setTraffic({
          totalOnline: Number(data.totalOnline) || 0,
          loggedInCount: Number(data.loggedInCount) || 0,
          guestCount: Number(data.guestCount) || 0,
          activeSessions: Array.isArray(data.activeSessions) ? data.activeSessions : [],
          checkedAt: data.checkedAt,
        });
      }
    } catch {
      // Silently preserve last known live snapshot on transient blip
    } finally {
      setIsLoading(false);
      if (manual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTraffic(false);
    const intervalId = window.setInterval(() => {
      fetchTraffic(false);
    }, 10_000);
    return () => window.clearInterval(intervalId);
  }, [fetchTraffic]);

  return (
    <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-2xl p-6 shadow-[0_8px_24px_rgba(80,60,40,0.04)] space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D4C6B3]/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DECFC0] flex items-center justify-center text-[#5C4529] shrink-0 shadow-2xs relative">
            <Activity size={18} />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border border-white" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-[19px] text-[#2C241E] font-medium leading-tight">
                Live Storefront Traffic
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold uppercase tracking-wider rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-xs text-[#7A6C5E] mt-0.5">
              Visitors active within the last 60 seconds · Auto-refreshes every 10s
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchTraffic(true)}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D4C6B3]/80 bg-white/60 hover:bg-white text-[#5C4529] text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 3 Compact Live Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white/60 border border-[#D4C6B3]/60 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[#7A6C5E] font-semibold block">
              Total Online Now
            </span>
            <span className="font-serif text-2xl font-semibold text-[#2C241E] mt-0.5 block">
              {isLoading ? "—" : traffic.totalOnline.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#EFE8DD] text-[#5C4529] flex items-center justify-center">
            <Users size={16} />
          </div>
        </div>

        <div className="bg-white/60 border border-[#D4C6B3]/60 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[#7A6C5E] font-semibold block">
              Signed-In Collectors
            </span>
            <span className="font-serif text-2xl font-semibold text-[#5C4529] mt-0.5 block">
              {isLoading ? "—" : traffic.loggedInCount.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#EFE8DD] text-[#5C4529] flex items-center justify-center">
            <UserCheck size={16} />
          </div>
        </div>

        <div className="bg-white/60 border border-[#D4C6B3]/60 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[#7A6C5E] font-semibold block">
              Guest Visitors
            </span>
            <span className="font-serif text-2xl font-semibold text-[#2C241E] mt-0.5 block">
              {isLoading ? "—" : traffic.guestCount.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#EFE8DD] text-[#7A6C5E] flex items-center justify-center">
            <Activity size={16} />
          </div>
        </div>
      </div>

      {/* Live Session Activity List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-[#7A6C5E] font-semibold">
            Active Storefront Sessions
          </span>
          <span className="text-[11px] text-[#8C7A6B]">
            {traffic.activeSessions.length} active
          </span>
        </div>

        {isLoading ? (
          <div className="py-6 text-center text-xs text-[#7A6C5E] bg-white/40 border border-[#D4C6B3]/40 rounded-xl">
            Syncing live visitor sessions...
          </div>
        ) : traffic.activeSessions.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#7A6C5E] bg-white/40 border border-[#D4C6B3]/40 rounded-xl">
            No active storefront visitors detected in the last 60 seconds.
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto luxury-scrollbar divide-y divide-[#D4C6B3]/40 border border-[#D4C6B3]/50 bg-white/55 rounded-xl">
            {traffic.activeSessions.map((session) => (
              <div
                key={session.sessionId}
                className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-white/75 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      session.isAuthenticated ? "bg-[#5C4529]" : "bg-emerald-500"
                    }`}
                  />
                  <DeviceIcon type={session.deviceType} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-[#2C241E] truncate">
                        {session.displayName}
                      </span>
                      <span
                        className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-semibold ${
                          session.isAuthenticated
                            ? "bg-[#5C4529] text-[#FAF6F0]"
                            : "bg-[#EFE8DD] text-[#7A6C5E] border border-[#D4C6B3]/70"
                        }`}
                      >
                        {session.isAuthenticated ? "Collector" : "Guest"}
                      </span>
                    </div>
                    {session.userEmail && session.userEmail !== session.displayName && (
                      <span className="text-[11px] text-[#7A6C5E] block truncate">
                        {session.userEmail}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-4 sm:pl-0">
                  <a
                    href={session.currentPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5C4529] hover:underline bg-[#FAF6F0] border border-[#D4C6B3]/60 px-2 py-0.5 rounded max-w-[240px] truncate"
                    title={session.currentPath}
                  >
                    <span className="truncate">{session.currentPath}</span>
                    <ExternalLink size={10} className="shrink-0" />
                  </a>
                  <span className="text-[11px] font-times text-[#8C7A6B] w-14 text-right shrink-0">
                    {session.secondsAgo <= 5 ? "Just now" : `${session.secondsAgo}s ago`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
