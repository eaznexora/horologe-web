"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Coins,
  Clock,
  Users,
  Mail,
  RefreshCw,
  BarChart3,
  Award,
  MapPin,
  ArrowUpRight,
  Watch,
  CheckCircle2,
} from "lucide-react";
import {
  AnalyticsKpiCard,
  RevenueVelocityChart,
  VaultInventoryCard,
  CheckoutFunnelCard,
  formatFullINR,
  formatCompactINR,
  type VelocityPoint,
  type FunnelStage,
} from "@/components/admin/analytics/AnalyticsVisuals";

type RangeOption = "7d" | "30d" | "90d" | "all";

interface AnalyticsResponse {
  success: boolean;
  range: RangeOption;
  generatedAt: string;
  kpis: {
    verifiedRevenue: number;
    verifiedOrdersCount: number;
    aov: number;
    revenueDeltaPercent: number | null;
    aovDeltaPercent: number | null;
    pendingPipelineValue: number;
    pendingPipelineCount: number;
    totalClients: number;
    newClientsInRange: number;
    clientsDeltaPercent: number | null;
    inquiriesTotal: number;
    inquiriesResolved: number;
    inquiriesInReview: number;
    inquiriesNew: number;
    watchInquiriesCount: number;
    generalInquiriesCount: number;
    inquiryResolutionRate: number;
    inquiriesDeltaPercent: number | null;
  };
  velocitySeries: VelocityPoint[];
  catalog: {
    totalTimepieces: number;
    activeCount: number;
    soldCount: number;
    draftCount: number;
    activeVaultValuation: number;
    soldArchiveValuation: number;
    topBrands: Array<{
      brand: string;
      verifiedRevenue: number;
      soldCount: number;
      activeCount: number;
      activeValuation: number;
      pendingCount: number;
    }>;
  };
  funnel: {
    stages: FunnelStage[];
    midCheckoutDropOffCount: number;
    midCheckoutDropOffValue: number;
    recoveredCheckoutCount: number;
    checkoutConversionRate: number;
    windowCompletionRate: number;
  };
  insights: {
    topCollectors: Array<{
      id: string;
      name: string;
      email: string;
      verifiedSpend: number;
      ordersCount: number;
      lastOrderAt: string;
      city: string;
    }>;
    recentLeads: Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
      type: "watch" | "general";
      subject: string;
      estimatedValue: number;
      status: "new" | "in_review" | "resolved";
      createdAt: string;
    }>;
    cityDistribution: Array<{
      city: string;
      state: string;
      orderCount: number;
      verifiedRevenue: number;
      pendingVolume: number;
    }>;
  };
}

const RANGE_OPTIONS: Array<{ key: RangeOption; label: string; fullLabel: string }> = [
  { key: "7d", label: "7D", fullLabel: "Last 7 Days" },
  { key: "30d", label: "30D", fullLabel: "Last 30 Days" },
  { key: "90d", label: "90D", fullLabel: "Last 90 Days" },
  { key: "all", label: "ALL TIME", fullLabel: "All Time Archive" },
];

function formatDateShort(iso?: string): string {
  if (!iso) return "--";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "--";
  }
}

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState<RangeOption>("30d");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchAnalytics = useCallback(
    async (selectedRange: RangeOption, manual = false) => {
      try {
        if (manual) setIsRefreshing(true);
        else setIsLoading(true);
        setErrorMsg(null);

        const res = await fetch(`/api/admin/analytics?range=${selectedRange}&t=${Date.now()}`, {
          cache: "no-store",
        });
        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.error || "Unable to load live analytics.");
        }

        setData(json);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load analytics";
        setErrorMsg(msg);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const activeRangeMeta = RANGE_OPTIONS.find((r) => r.key === range) || RANGE_OPTIONS[1];
  const kpis = data?.kpis;
  const catalog = data?.catalog;
  const funnel = data?.funnel;
  const insights = data?.insights;

  const topBrandMaxRev = Math.max(
    1,
    ...(catalog?.topBrands.map((b) => Math.max(b.verifiedRevenue, b.activeValuation)) || [1])
  );
  const topCityMaxOrders = Math.max(
    1,
    ...(insights?.cityDistribution.map((c) => c.orderCount) || [1])
  );

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* =================================================================== */}
      {/* 1. EXECUTIVE HEADER + DATE RANGE FILTER + REFRESH                   */}
      {/* =================================================================== */}
      <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[#5C4529] font-semibold">
            <BarChart3 size={14} />
            <span>Maison Command • Revenue &amp; Vault Intelligence</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2C241E] mt-1 tracking-tight uppercase">
            Executive Analytics Desk
          </h1>
          <p className="text-xs sm:text-sm text-[#5A4D41] mt-1 max-w-2xl leading-relaxed">
            Real-time MongoDB aggregations across verified RTGS/NEFT settlements, 24-hour pending escrow pipelines, catalog valuation, and collector conversions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Date Range Segmented Filter */}
          <div
            role="group"
            aria-label="Analytics date range"
            className="inline-flex items-center bg-[#EFE8DD] border border-[#2C241E]/15 p-1 rounded-none"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`px-3.5 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer ${
                  range === opt.key
                    ? "bg-[#2C241E] text-[#FAF6F0]"
                    : "text-[#5A4D41] hover:text-[#2C241E]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Manual Refresh Button */}
          <button
            type="button"
            onClick={() => fetchAnalytics(range, true)}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-2 bg-[#EFE8DD] hover:bg-[#E7DDD2] text-[#2C241E] border border-[#2C241E]/15 hover:border-[#5C4529] px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={isRefreshing || isLoading ? "animate-spin text-[#5C4529]" : "text-[#5C4529]"}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Zero-Red Policy Error Banner */}
      {errorMsg && (
        <div className="bg-[#EFE8DD] border border-[#5C4529] text-[#5C4529] px-4 py-3 text-xs font-medium rounded-none flex items-center justify-between gap-4">
          <span>Unable to refresh analytics: {errorMsg}</span>
          <button
            type="button"
            onClick={() => fetchAnalytics(range, true)}
            className="underline font-semibold uppercase tracking-wider cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. EXECUTIVE KPI SUMMARY (4 CARDS)                                  */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <AnalyticsKpiCard
          label="Verified Captured Revenue"
          value={kpis ? formatFullINR(kpis.verifiedRevenue) : "₹ 0"}
          sublabel={
            kpis
              ? `AOV: ${formatFullINR(kpis.aov)} • ${kpis.verifiedOrdersCount} settled order${kpis.verifiedOrdersCount === 1 ? "" : "s"}`
              : "Loading settlement ledger..."
          }
          deltaPercent={kpis?.revenueDeltaPercent}
          deltaHint="vs prior period"
          badgeText={range === "all" ? "ALL TIME SETTLED" : undefined}
          icon={Coins}
          tone="bronze"
          sparkBars={[30, 48, 40, 74, 96]}
          loading={isLoading}
        />

        <AnalyticsKpiCard
          label="Pending 24h Escrow Pipeline"
          value={kpis ? formatFullINR(kpis.pendingPipelineValue) : "₹ 0"}
          sublabel={
            kpis
              ? `${kpis.pendingPipelineCount} active order${kpis.pendingPipelineCount === 1 ? "" : "s"} awaiting RTGS / NEFT`
              : "Scanning open windows..."
          }
          badgeText="24H WIRE WINDOW"
          icon={Clock}
          tone="espresso"
          sparkBars={[55, 65, 45, 70, 60]}
          loading={isLoading}
        />

        <AnalyticsKpiCard
          label="Registered Vault Collectors"
          value={kpis ? kpis.totalClients.toLocaleString("en-IN") : "0"}
          sublabel={
            kpis
              ? `+${kpis.newClientsInRange.toLocaleString("en-IN")} new registrations (${activeRangeMeta.label})`
              : "Querying client directory..."
          }
          deltaPercent={kpis?.clientsDeltaPercent}
          deltaHint="new signups vs prior"
          badgeText={range === "all" ? "ACTIVE DIRECTORY" : undefined}
          icon={Users}
          tone="olive"
          sparkBars={[28, 42, 58, 76, 100]}
          loading={isLoading}
        />

        <AnalyticsKpiCard
          label="Concierge & Valuation Leads"
          value={kpis ? kpis.inquiriesTotal.toLocaleString("en-IN") : "0"}
          sublabel={
            kpis
              ? `${kpis.inquiryResolutionRate}% resolved (${kpis.inquiriesResolved}/${kpis.inquiriesTotal}) • ${kpis.watchInquiriesCount} watch`
              : "Querying inquiry desk..."
          }
          deltaPercent={kpis?.inquiriesDeltaPercent}
          deltaHint="lead volume vs prior"
          badgeText={range === "all" ? `${kpis?.inquiryResolutionRate ?? 0}% RESOLVED` : undefined}
          icon={Mail}
          tone="bronze"
          sparkBars={[36, 52, 64, 70, 88]}
          loading={isLoading}
        />
      </div>

      {/* =================================================================== */}
      {/* 3. REVENUE VELOCITY CHART + VAULT INVENTORY DONUT                   */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <RevenueVelocityChart
            data={data?.velocitySeries || []}
            rangeLabel={activeRangeMeta.fullLabel}
            loading={isLoading}
          />
        </div>
        <div className="lg:col-span-4">
          <VaultInventoryCard
            activeCount={catalog?.activeCount || 0}
            soldCount={catalog?.soldCount || 0}
            draftCount={catalog?.draftCount || 0}
            activeVaultValuation={catalog?.activeVaultValuation || 0}
            soldArchiveValuation={catalog?.soldArchiveValuation || 0}
            loading={isLoading}
          />
        </div>
      </div>

      {/* =================================================================== */}
      {/* 4. CHECKOUT CONVERSION FUNNEL + TOP BRANDS PERFORMANCE              */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5">
          <CheckoutFunnelCard
            stages={funnel?.stages || []}
            midCheckoutDropOffCount={funnel?.midCheckoutDropOffCount || 0}
            midCheckoutDropOffValue={funnel?.midCheckoutDropOffValue || 0}
            recoveredCheckoutCount={funnel?.recoveredCheckoutCount || 0}
            checkoutConversionRate={funnel?.checkoutConversionRate || 0}
            windowCompletionRate={funnel?.windowCompletionRate || 0}
            loading={isLoading}
          />
        </div>

        <div className="lg:col-span-7 bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#2C241E]/10">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
                MAISON CATALOG ANALYTICS
              </span>
              <h3 className="font-serif text-lg sm:text-xl text-[#2C241E] font-semibold mt-0.5">
                Top Performing Watch Brands &amp; Vault Depth
              </h3>
            </div>
            <Link
              href="/admin/products"
              className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#5C4529] hover:text-[#2C241E] inline-flex items-center gap-1"
            >
              <span>Manage Catalog</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {isLoading ? (
            <div className="py-16 text-center text-xs text-[#7A6C5E] animate-pulse">
              Aggregating Brand &amp; Category Performance...
            </div>
          ) : !catalog?.topBrands || catalog.topBrands.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#7A6C5E]">
              No brand catalog records found.
            </div>
          ) : (
            <div className="overflow-x-auto mt-3 flex-1">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#2C241E]/15 text-[10px] font-mono uppercase tracking-wider text-[#7A6C5E]">
                    <th className="py-2.5 pr-3">Brand / Maison</th>
                    <th className="py-2.5 px-3 text-right">Verified Revenue</th>
                    <th className="py-2.5 px-3 text-center">Sold</th>
                    <th className="py-2.5 px-3 text-center">Active</th>
                    <th className="py-2.5 pl-3 text-right">Active Valuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2C241E]/10">
                  {catalog.topBrands.map((b) => {
                    const barMeasure = Math.max(b.verifiedRevenue, b.activeValuation);
                    const pctWidth = Math.max(4, Math.round((barMeasure / topBrandMaxRev) * 100));
                    return (
                      <tr key={b.brand} className="hover:bg-[#EFE8DD]/50 transition-colors">
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-[#2C241E]">{b.brand}</div>
                          <div className="w-28 h-1 bg-[#EFE8DD] mt-1">
                            <div
                              className="h-full bg-[#5C4529]"
                              style={{ width: `${pctWidth}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-['Times_New_Roman',serif] font-bold text-[#2C241E]">
                          {b.verifiedRevenue > 0 ? formatFullINR(b.verifiedRevenue) : "—"}
                        </td>
                        <td className="py-3 px-3 text-center font-['Times_New_Roman',serif]">
                          <span className="inline-block px-2 py-0.5 bg-[#2C241E] text-[#FAF6F0] text-[11px] font-semibold">
                            {b.soldCount}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-['Times_New_Roman',serif] text-[#5C4529] font-semibold">
                          {b.activeCount}
                        </td>
                        <td className="py-3 pl-3 text-right font-['Times_New_Roman',serif] text-[#5A4D41]">
                          {formatCompactINR(b.activeValuation)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* 5. CLIENT & ACQUISITION INSIGHTS (3-COLUMN BREAKDOWN)               */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card A: Top High-Value Collectors */}
        <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#2C241E]/10 mb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
                  PATRON RANKINGS
                </span>
                <h3 className="font-serif text-base text-[#2C241E] font-semibold flex items-center gap-1.5 mt-0.5">
                  <Award size={15} className="text-[#5C4529]" />
                  <span>Top Collectors (Verified Spend)</span>
                </h3>
              </div>
              <Link
                href="/admin/users"
                className="text-[10px] font-mono uppercase text-[#5C4529] hover:underline"
              >
                Directory →
              </Link>
            </div>

            {isLoading ? (
              <div className="py-10 text-center text-xs text-[#7A6C5E] animate-pulse">
                Loading Collector Rankings...
              </div>
            ) : !insights?.topCollectors || insights.topCollectors.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#7A6C5E]">
                No verified paid acquisitions in {activeRangeMeta.label}.
              </div>
            ) : (
              <div className="divide-y divide-[#2C241E]/10">
                {insights.topCollectors.map((col, idx) => (
                  <div key={col.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-['Times_New_Roman',serif] text-[11px] font-bold w-5 h-5 bg-[#EFE8DD] border border-[#2C241E]/15 flex items-center justify-center shrink-0 text-[#5C4529]">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-xs text-[#2C241E] truncate">
                          {col.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#7A6C5E] block pl-7 truncate">
                        {col.city} • {col.ordersCount} verified order{col.ordersCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-['Times_New_Roman',serif] font-bold text-xs text-[#2C241E] block">
                        {formatFullINR(col.verifiedSpend)}
                      </span>
                      <span className="text-[10px] text-[#8C7A6B]">
                        {formatDateShort(col.lastOrderAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Card B: Recent Concierge & Valuation Leads */}
        <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#2C241E]/10 mb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
                  CONCIERGE PIPELINE
                </span>
                <h3 className="font-serif text-base text-[#2C241E] font-semibold flex items-center gap-1.5 mt-0.5">
                  <Watch size={15} className="text-[#5C4529]" />
                  <span>Recent Acquisition &amp; Sourcing Leads</span>
                </h3>
              </div>
              <Link
                href="/admin/inquiries"
                className="text-[10px] font-mono uppercase text-[#5C4529] hover:underline"
              >
                All Leads →
              </Link>
            </div>

            {isLoading ? (
              <div className="py-10 text-center text-xs text-[#7A6C5E] animate-pulse">
                Loading Concierge Leads...
              </div>
            ) : !insights?.recentLeads || insights.recentLeads.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#7A6C5E]">
                No inquiries recorded in {activeRangeMeta.label}.
              </div>
            ) : (
              <div className="divide-y divide-[#2C241E]/10">
                {insights.recentLeads.map((lead) => (
                  <div key={lead.id} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-[#2C241E] truncate">
                        {lead.name}
                      </span>
                      <span
                        className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 border rounded-none shrink-0 ${
                          lead.status === "resolved"
                            ? "bg-[#2F6B3D]/10 text-[#2F6B3D] border-[#2F6B3D]/30"
                            : "bg-[#EFE8DD] text-[#5C4529] border-[#5C4529]/30"
                        }`}
                      >
                        {lead.status === "in_review" ? "IN REVIEW" : lead.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A4D41] truncate">{lead.subject}</p>
                    <div className="flex items-center justify-between text-[10px] text-[#8C7A6B]">
                      <span>{lead.type === "watch" ? "Watch Inquiry" : "Concierge Desk"}</span>
                      <span className="font-['Times_New_Roman',serif]">
                        {formatDateShort(lead.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Card C: Geographic City Distribution */}
        <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#2C241E]/10 mb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
                  ARMORED LOGISTICS FOOTPRINT
                </span>
                <h3 className="font-serif text-base text-[#2C241E] font-semibold flex items-center gap-1.5 mt-0.5">
                  <MapPin size={15} className="text-[#5C4529]" />
                  <span>Geographic Distribution</span>
                </h3>
              </div>
              <Link
                href="/admin/orders"
                className="text-[10px] font-mono uppercase text-[#5C4529] hover:underline"
              >
                Order Ledger →
              </Link>
            </div>

            {isLoading ? (
              <div className="py-10 text-center text-xs text-[#7A6C5E] animate-pulse">
                Mapping Delivery Destinations...
              </div>
            ) : !insights?.cityDistribution || insights.cityDistribution.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#7A6C5E]">
                No shipping destination data in {activeRangeMeta.label}.
              </div>
            ) : (
              <div className="space-y-3">
                {insights.cityDistribution.map((c) => {
                  const pct = Math.max(8, Math.round((c.orderCount / topCityMaxOrders) * 100));
                  return (
                    <div key={`${c.city}-${c.state}`} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-semibold text-[#2C241E]">
                            {c.city}
                          </span>
                          {c.state && (
                            <span className="text-[10px] text-[#8C7A6B] ml-1">
                              ({c.state})
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0 font-['Times_New_Roman',serif]">
                          <span className="font-bold text-[#2C241E]">
                            {c.orderCount} order{c.orderCount === 1 ? "" : "s"}
                          </span>
                          {c.verifiedRevenue > 0 && (
                            <span className="text-[11px] text-[#5C4529] ml-2">
                              {formatCompactINR(c.verifiedRevenue)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-[#EFE8DD] border border-[#2C241E]/10">
                        <div
                          className="h-full bg-[#5C4529]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#2C241E]/10 flex items-center justify-between text-[11px] text-[#7A6C5E]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={12} className="text-[#5C4529]" />
              Live MongoDB Aggregation
            </span>
            <span className="font-['Times_New_Roman',serif]">
              {data?.generatedAt ? formatDateShort(data.generatedAt) : "--"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
