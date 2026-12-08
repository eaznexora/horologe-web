"use client";

import React, { useState, useId } from "react";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";

export function formatCompactINR(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 10000000) {
    return `₹${(val / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `₹${(val / 100000).toFixed(2)} L`;
  }
  if (abs >= 1000) {
    return `₹${(val / 1000).toFixed(1)}K`;
  }
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function formatFullINR(val: number): string {
  return `₹ ${Math.round(val || 0).toLocaleString("en-IN")}`;
}

/* -------------------------------------------------------------------------- */
/*                                 KPI CARD                                   */
/* -------------------------------------------------------------------------- */

export interface AnalyticsKpiCardProps {
  label: string;
  value: string;
  sublabel: string;
  deltaPercent?: number | null;
  deltaHint?: string;
  badgeText?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  sparkBars?: number[];
  tone?: "bronze" | "olive" | "espresso";
  loading?: boolean;
}

export function AnalyticsKpiCard({
  label,
  value,
  sublabel,
  deltaPercent,
  deltaHint = "vs prior period",
  badgeText,
  icon: Icon,
  sparkBars = [35, 50, 42, 72, 92],
  tone = "bronze",
  loading = false,
}: AnalyticsKpiCardProps) {
  const isPositive = typeof deltaPercent === "number" && deltaPercent > 0;
  const isNegative = typeof deltaPercent === "number" && deltaPercent < 0;

  const barColor =
    tone === "olive"
      ? "bg-[#2F6B3D]"
      : tone === "espresso"
      ? "bg-[#2C241E]"
      : "bg-[#5C4529]";

  return (
    <div className="relative bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 flex flex-col justify-between transition-colors hover:border-[#5C4529]/45">
      {/* Top bronze hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#5C4529]"
      />

      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="h-3 w-28 bg-[#EFE8DD]" />
            <div className="h-9 w-9 bg-[#EFE8DD]" />
          </div>
          <div className="h-7 w-36 bg-[#EFE8DD]" />
          <div className="h-3 w-24 bg-[#EFE8DD]" />
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#7A6C5E] block">
                {label}
              </span>
              <div className="font-['Times_New_Roman',serif] text-[24px] lg:text-[28px] font-bold text-[#2C241E] mt-1.5 leading-tight tracking-tight break-words">
                {value}
              </div>
            </div>
            <div className="w-9 h-9 bg-[#EFE8DD] border border-[#2C241E]/15 text-[#5C4529] flex items-center justify-center shrink-0 rounded-none">
              <Icon size={17} />
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#2C241E]/10 flex items-end justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] text-[#5A4D41] truncate">{sublabel}</p>

              {deltaPercent !== undefined && deltaPercent !== null ? (
                <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                  <span
                    className={`inline-flex items-center gap-0.5 font-['Times_New_Roman',serif] font-semibold px-1.5 py-0.5 border rounded-none ${
                      isPositive
                        ? "bg-[#2F6B3D]/10 text-[#2F6B3D] border-[#2F6B3D]/25"
                        : isNegative
                        ? "bg-[#EFE8DD] text-[#7A6C5E] border-[#2C241E]/15"
                        : "bg-[#EFE8DD] text-[#5C4529] border-[#5C4529]/25"
                    }`}
                  >
                    {isPositive ? (
                      <ArrowUp size={10} />
                    ) : isNegative ? (
                      <ArrowDown size={10} />
                    ) : (
                      <Minus size={10} />
                    )}
                    {deltaPercent > 0 ? `+${deltaPercent}%` : `${deltaPercent}%`}
                  </span>
                  <span className="text-[#8C7A6B] text-[10px]">{deltaHint}</span>
                </div>
              ) : badgeText ? (
                <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 bg-[#EFE8DD] border border-[#5C4529]/25 text-[#5C4529] rounded-none">
                  {badgeText}
                </span>
              ) : null}
            </div>

            {/* Mini Sparkline Bars */}
            <div className="flex items-end gap-1 h-5 shrink-0" aria-hidden="true">
              {sparkBars.map((pct, i) => (
                <span
                  key={i}
                  className={`w-1 rounded-none ${barColor}`}
                  style={{
                    height: `${Math.max(15, Math.min(100, pct))}%`,
                    opacity: 0.35 + (i / Math.max(sparkBars.length - 1, 1)) * 0.65,
                  }}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                       REVENUE & ORDER VELOCITY CHART                       */
/* -------------------------------------------------------------------------- */

export interface VelocityPoint {
  key: string;
  label: string;
  capturedRevenue: number;
  pendingVolume: number;
  capturedCount: number;
  pendingCount: number;
}

export function RevenueVelocityChart({
  data,
  rangeLabel,
  loading = false,
}: {
  data: VelocityPoint[];
  rangeLabel: string;
  loading?: boolean;
}) {
  const [chartMode, setChartMode] = useState<"area" | "bars">("area");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradCaptured = `gradCap-${uid}`;
  const gradPending = `gradPen-${uid}`;

  const width = 760;
  const height = 290;
  const padding = { top: 20, right: 20, bottom: 36, left: 68 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const rawMax =
    data.length > 0
      ? Math.max(...data.map((d) => Math.max(d.capturedRevenue, d.pendingVolume)), 0)
      : 0;
  const maxVal = rawMax > 0 ? Math.ceil(rawMax * 1.15) : 100000;

  const getY = (val: number) => padding.top + innerH - (val / maxVal) * innerH;
  const getX = (idx: number) =>
    data.length <= 1
      ? padding.left + innerW / 2
      : padding.left + (idx / (data.length - 1)) * innerW;

  const buildSmoothPath = (vals: number[]) => {
    if (vals.length === 0) return "";
    if (vals.length === 1) {
      const y = getY(vals[0]);
      return `M ${padding.left} ${y} L ${width - padding.right} ${y}`;
    }
    const pts = vals.map((v, i) => ({ x: getX(i), y: getY(v) }));
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = i > 0 ? pts[i - 1] : pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = i < pts.length - 2 ? pts[i + 2] : p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.min(padding.top + innerH, Math.max(padding.top, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.min(padding.top + innerH, Math.max(padding.top, p2.y - (p3.y - p1.y) / 6));

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  const capturedVals = data.map((d) => d.capturedRevenue);
  const pendingVals = data.map((d) => d.pendingVolume);

  const capturedLine = buildSmoothPath(capturedVals);
  const pendingLine = buildSmoothPath(pendingVals);
  const capturedArea =
    data.length > 0
      ? `${capturedLine} L ${getX(data.length - 1).toFixed(1)} ${(padding.top + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padding.top + innerH).toFixed(1)} Z`
      : "";
  const pendingArea =
    data.length > 0
      ? `${pendingLine} L ${getX(data.length - 1).toFixed(1)} ${(padding.top + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padding.top + innerH).toFixed(1)} Z`
      : "";

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r));
  const totalCaptured = data.reduce((s, d) => s + d.capturedRevenue, 0);
  const totalPending = data.reduce((s, d) => s + d.pendingVolume, 0);
  const activePoint = hoverIndex !== null && hoverIndex < data.length ? data[hoverIndex] : null;

  // Decide which X-axis labels to show to prevent crowding
  const labelStride = data.length > 18 ? 4 : data.length > 10 ? 2 : 1;

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (data.length === 0) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setHoverIndex((p) => (p === null || p >= data.length - 1 ? 0 : p + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setHoverIndex((p) => (p === null || p <= 0 ? data.length - 1 : p - 1));
    } else if (e.key === "Escape") {
      e.preventDefault();
      setHoverIndex(null);
    }
  };

  return (
    <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 sm:p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#2C241E]/10">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
            REVENUE &amp; SETTLEMENT VELOCITY • {rangeLabel}
          </span>
          <h3 className="font-serif text-lg sm:text-xl text-[#2C241E] font-semibold mt-0.5">
            Captured Revenue vs. Pending 24h Transfer Volume
          </h3>
        </div>

        <div className="flex items-center gap-1 bg-[#EFE8DD] p-1 border border-[#2C241E]/15 rounded-none self-start sm:self-center">
          <button
            type="button"
            onClick={() => setChartMode("area")}
            className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer ${
              chartMode === "area"
                ? "bg-[#2C241E] text-[#FAF6F0]"
                : "text-[#5A4D41] hover:text-[#2C241E]"
            }`}
          >
            Area Trend
          </button>
          <button
            type="button"
            onClick={() => setChartMode("bars")}
            className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer ${
              chartMode === "bars"
                ? "bg-[#2C241E] text-[#FAF6F0]"
                : "text-[#5A4D41] hover:text-[#2C241E]"
            }`}
          >
            Volume Bars
          </button>
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="h-[290px] flex items-center justify-center animate-pulse bg-[#EFE8DD]/40 mt-4">
          <span className="text-xs font-mono uppercase tracking-widest text-[#7A6C5E]">
            Aggregating Settlement Time-Series...
          </span>
        </div>
      ) : data.length === 0 ? (
        <div className="h-[290px] flex items-center justify-center text-xs text-[#7A6C5E] mt-4">
          No revenue velocity data recorded in this period.
        </div>
      ) : (
        <div className="relative mt-4">
          <div className="sr-only" aria-live="polite">
            {activePoint
              ? `${activePoint.label}: Captured ${formatFullINR(activePoint.capturedRevenue)}, Pending ${formatFullINR(activePoint.pendingVolume)}`
              : "Revenue and order velocity chart."}
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto overflow-visible select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#5C4529]"
            tabIndex={0}
            role="region"
            aria-label="Revenue and pending transfer velocity chart"
            onKeyDown={handleKeyDown}
            onMouseLeave={() => setHoverIndex(null)}
          >
            <defs>
              <linearGradient id={gradCaptured} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5C4529" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#5C4529" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={gradPending} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8C6D3F" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#8C6D3F" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines & Y Ticks */}
            {yTicks.map((tick, idx) => {
              const y = getY(tick);
              return (
                <g key={idx}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={width - padding.right}
                    y2={y}
                    stroke="#2C241E"
                    strokeOpacity={tick === 0 ? 0.2 : 0.08}
                    strokeDasharray={tick === 0 ? undefined : "3 3"}
                    strokeWidth="1"
                  />
                  <text
                    x={padding.left - 10}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fill="#7A6C5E"
                    fontFamily="Times New Roman, serif"
                  >
                    {formatCompactINR(tick)}
                  </text>
                </g>
              );
            })}

            {chartMode === "area" ? (
              <>
                {pendingArea && <path d={pendingArea} fill={`url(#${gradPending})`} />}
                {capturedArea && <path d={capturedArea} fill={`url(#${gradCaptured})`} />}
                {pendingLine && (
                  <path
                    d={pendingLine}
                    fill="none"
                    stroke="#8C6D3F"
                    strokeWidth="1.8"
                    strokeDasharray="4 4"
                  />
                )}
                {capturedLine && (
                  <path
                    d={capturedLine}
                    fill="none"
                    stroke="#5C4529"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                )}
              </>
            ) : (
              /* Grouped Sharp Rectangular Volume Bars */
              data.map((d, i) => {
                const slotWidth = innerW / Math.max(data.length, 1);
                const centerX =
                  data.length <= 1
                    ? padding.left + innerW / 2
                    : padding.left + (i / (data.length - 1)) * innerW;
                const barW = Math.max(3, Math.min(12, slotWidth * 0.34));
                const capH = (d.capturedRevenue / maxVal) * innerH;
                const penH = (d.pendingVolume / maxVal) * innerH;
                const baseY = padding.top + innerH;

                return (
                  <g key={d.key}>
                    <rect
                      x={centerX - barW - 1}
                      y={baseY - capH}
                      width={barW}
                      height={Math.max(0, capH)}
                      fill="#5C4529"
                      opacity={hoverIndex === null || hoverIndex === i ? 0.95 : 0.45}
                    />
                    <rect
                      x={centerX + 1}
                      y={baseY - penH}
                      width={barW}
                      height={Math.max(0, penH)}
                      fill="#C6B29A"
                      opacity={hoverIndex === null || hoverIndex === i ? 0.95 : 0.45}
                    />
                  </g>
                );
              })
            )}

            {/* X-axis Labels, Hover Crosshair & Hit Areas */}
            {data.map((d, i) => {
              const x = getX(i);
              const showLabel = i === 0 || i === data.length - 1 || i % labelStride === 0;
              const isHovered = hoverIndex === i;
              const hitW = innerW / Math.max(data.length - 1, 1);

              return (
                <g key={d.key}>
                  {showLabel && (
                    <text
                      x={x}
                      y={height - 10}
                      textAnchor="middle"
                      fontSize={10}
                      fill={isHovered ? "#2C241E" : "#7A6C5E"}
                      fontWeight={isHovered ? 700 : 400}
                      fontFamily="Times New Roman, serif"
                    >
                      {d.label}
                    </text>
                  )}

                  {isHovered && (
                    <line
                      x1={x}
                      y1={padding.top}
                      x2={x}
                      y2={padding.top + innerH}
                      stroke="#5C4529"
                      strokeOpacity={0.45}
                      strokeDasharray="2 2"
                      strokeWidth="1"
                    />
                  )}

                  {chartMode === "area" && isHovered && (
                    <>
                      <circle
                        cx={x}
                        cy={getY(d.pendingVolume)}
                        r={4}
                        fill="#8C6D3F"
                        stroke="#FDFBF7"
                        strokeWidth={2}
                      />
                      <circle
                        cx={x}
                        cy={getY(d.capturedRevenue)}
                        r={5}
                        fill="#5C4529"
                        stroke="#FDFBF7"
                        strokeWidth={2}
                      />
                    </>
                  )}

                  <rect
                    x={x - hitW / 2}
                    y={padding.top}
                    width={hitW}
                    height={innerH + padding.bottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIndex(i)}
                  />
                </g>
              );
            })}
          </svg>

          {/* Floating Tooltip */}
          {activePoint && hoverIndex !== null && (
            <div
              className="pointer-events-none absolute top-2 bg-[#2C241E] text-[#FAF6F0] border border-[#5C4529] px-3 py-2 text-xs shadow-lg z-20 min-w-[200px] rounded-none"
              style={{
                left: `${Math.min(Math.max((getX(hoverIndex) / width) * 100, 18), 82)}%`,
                transform: "translateX(-50%)",
              }}
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#EFE8DD]/75 mb-1">
                {activePoint.label}
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-[#EFE8DD]">
                  <span className="w-2 h-2 bg-[#5C4529] border border-[#FAF6F0]/40 inline-block" />
                  Captured ({activePoint.capturedCount}):
                </span>
                <span className="font-['Times_New_Roman',serif] font-bold">
                  {formatFullINR(activePoint.capturedRevenue)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 mt-0.5">
                <span className="flex items-center gap-1.5 text-[#EFE8DD]/85">
                  <span className="w-2 h-2 bg-[#C6B29A] inline-block" />
                  Pending 24h ({activePoint.pendingCount}):
                </span>
                <span className="font-['Times_New_Roman',serif] font-semibold">
                  {formatFullINR(activePoint.pendingVolume)}
                </span>
              </div>
            </div>
          )}

          {/* Accessible Data Table Fallback */}
          <table className="sr-only">
            <caption>Revenue vs Pending 24h Transfer Volume</caption>
            <thead>
              <tr>
                <th>Period</th>
                <th>Captured Revenue</th>
                <th>Pending 24h Transfer Volume</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.key}>
                  <td>{row.label}</td>
                  <td>{formatFullINR(row.capturedRevenue)}</td>
                  <td>{formatFullINR(row.pendingVolume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Legend & Period Totals Strip */}
      <div className="mt-4 pt-3 border-t border-[#2C241E]/10 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#5C4529] inline-block" />
            <span className="text-[#5A4D41]">
              Verified Captured:{" "}
              <strong className="font-['Times_New_Roman',serif] text-[#2C241E]">
                {formatFullINR(totalCaptured)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-[#8C6D3F] inline-block" />
            <span className="text-[#5A4D41]">
              Pending 24h Window:{" "}
              <strong className="font-['Times_New_Roman',serif] text-[#2C241E]">
                {formatFullINR(totalPending)}
              </strong>
            </span>
          </div>
        </div>
        <span className="text-[11px] font-mono text-[#8C7A6B]">
          Hover or use ←/→ keys to inspect points
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                       VAULT INVENTORY BREAKDOWN DONUT                      */
/* -------------------------------------------------------------------------- */

export function VaultInventoryCard({
  activeCount,
  soldCount,
  draftCount,
  activeVaultValuation,
  soldArchiveValuation,
  loading = false,
}: {
  activeCount: number;
  soldCount: number;
  draftCount: number;
  activeVaultValuation: number;
  soldArchiveValuation: number;
  loading?: boolean;
}) {
  const [selectedSlice, setSelectedSlice] = useState<string | null>(null);

  const slices = [
    { key: "active", label: "Active Boutique Inventory", count: activeCount, color: "#5C4529" },
    { key: "sold", label: "Acquired (Sold Archive)", count: soldCount, color: "#2C241E" },
    { key: "draft", label: "Curation / Drafts", count: draftCount, color: "#C6B29A" },
  ];

  const total = Math.max(1, activeCount + soldCount + draftCount);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = slices.map((s) => {
    const fraction = s.count / total;
    const dash = fraction * circumference;
    const offset = -cumulativePercent * circumference;
    cumulativePercent += fraction;
    return { ...s, fraction, dash, offset };
  });

  const activeSliceObj =
    segments.find((s) => s.key === selectedSlice) || segments[0];

  return (
    <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="pb-4 border-b border-[#2C241E]/10">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
          CATALOG DEPTH &amp; VALUATION
        </span>
        <h3 className="font-serif text-lg sm:text-xl text-[#2C241E] font-semibold mt-0.5">
          Vault Stock Mix
        </h3>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-[#7A6C5E] animate-pulse">
          Calculating Vault Valuation...
        </div>
      ) : (
        <div className="flex flex-col justify-between flex-1 pt-4 gap-5">
          {/* Interactive SVG Donut */}
          <div className="flex items-center justify-center relative">
            <svg viewBox="0 0 160 160" className="w-40 h-40 -rotate-90">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#EFE8DD"
                strokeWidth="18"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={selectedSlice === seg.key ? 21 : 18}
                  strokeDasharray={`${seg.dash} ${circumference}`}
                  strokeDashoffset={seg.offset}
                  className="cursor-pointer transition-all duration-200"
                  opacity={selectedSlice && selectedSlice !== seg.key ? 0.45 : 1}
                  onMouseEnter={() => setSelectedSlice(seg.key)}
                  onMouseLeave={() => setSelectedSlice(null)}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="font-['Times_New_Roman',serif] text-2xl font-bold text-[#2C241E]">
                {selectedSlice ? activeSliceObj.count : activeCount + soldCount + draftCount}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#7A6C5E] leading-tight">
                {selectedSlice ? activeSliceObj.label.split(" ")[0] : "Total Watches"}
              </span>
            </div>
          </div>

          {/* Interactive Legend Breakdown */}
          <div className="space-y-2">
            {segments.map((seg) => {
              const pct = ((seg.count / total) * 100).toFixed(1);
              return (
                <div
                  key={seg.key}
                  onMouseEnter={() => setSelectedSlice(seg.key)}
                  onMouseLeave={() => setSelectedSlice(null)}
                  className={`flex items-center justify-between px-3 py-2 border transition-colors cursor-pointer rounded-none text-xs ${
                    selectedSlice === seg.key
                      ? "bg-[#EFE8DD] border-[#5C4529]/45"
                      : "bg-[#FAF6F0]/60 border-[#2C241E]/10"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-[#2C241E] font-medium truncate">{seg.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-['Times_New_Roman',serif]">
                    <span className="font-bold text-[#2C241E]">{seg.count}</span>
                    <span className="text-[11px] text-[#7A6C5E]">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active & Archive Valuation Summary */}
          <div className="bg-[#EFE8DD] border border-[#2C241E]/15 p-3.5 space-y-2 rounded-none text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#5A4D41] uppercase font-mono text-[10px] tracking-wider">
                Active Vault Valuation
              </span>
              <span className="font-['Times_New_Roman',serif] font-bold text-sm text-[#2C241E]">
                {formatFullINR(activeVaultValuation)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#2C241E]/10 pt-2">
              <span className="text-[#7A6C5E] uppercase font-mono text-[10px] tracking-wider">
                Acquired Archive Valuation
              </span>
              <span className="font-['Times_New_Roman',serif] font-semibold text-xs text-[#5C4529]">
                {formatFullINR(soldArchiveValuation)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                       CHECKOUT & CONVERSION FUNNEL                         */
/* -------------------------------------------------------------------------- */

export interface FunnelStage {
  key: string;
  label: string;
  sublabel: string;
  count: number;
}

export function CheckoutFunnelCard({
  stages,
  midCheckoutDropOffCount,
  midCheckoutDropOffValue,
  recoveredCheckoutCount,
  checkoutConversionRate,
  windowCompletionRate,
  loading = false,
}: {
  stages: FunnelStage[];
  midCheckoutDropOffCount: number;
  midCheckoutDropOffValue: number;
  recoveredCheckoutCount: number;
  checkoutConversionRate: number;
  windowCompletionRate: number;
  loading?: boolean;
}) {
  const topCount = Math.max(1, stages[0]?.count || 0);
  const toneShades = ["#C6B29A", "#8C6D3F", "#5C4529", "#2C241E"];

  return (
    <div className="bg-[#FDFBF7] border border-[#2C241E]/15 rounded-none p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="pb-4 border-b border-[#2C241E]/10 flex items-start justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C6D3F] font-semibold block">
            ACQUISITION CONVERSION FUNNEL
          </span>
          <h3 className="font-serif text-lg sm:text-xl text-[#2C241E] font-semibold mt-0.5">
            Checkout to Verified Settlement
          </h3>
        </div>
        <div className="text-right shrink-0">
          <span className="font-['Times_New_Roman',serif] text-xl font-bold text-[#5C4529] block leading-none">
            {checkoutConversionRate}%
          </span>
          <span className="text-[10px] font-mono uppercase text-[#7A6C5E]">
            Checkout Conv.
          </span>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-[#7A6C5E] animate-pulse">
          Computing Funnel Conversion Metrics...
        </div>
      ) : (
        <div className="flex flex-col justify-between flex-1 pt-4 gap-4">
          <div className="space-y-3.5">
            {stages.map((stage, idx) => {
              const pctOfTop =
                stages[0]?.count > 0
                  ? Math.round((stage.count / topCount) * 100)
                  : 0;
              const prevCount = idx > 0 ? stages[idx - 1].count : stage.count;
              const stepRetention =
                idx > 0 && prevCount > 0
                  ? `${Math.round((stage.count / prevCount) * 100)}% step retention`
                  : "Top of funnel";

              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#2C241E] block truncate">
                        {idx + 1}. {stage.label}
                      </span>
                      <span className="text-[10px] text-[#7A6C5E] block">
                        {stage.sublabel} · {stepRetention}
                      </span>
                    </div>
                    <div className="text-right shrink-0 font-['Times_New_Roman',serif]">
                      <span className="text-sm font-bold text-[#2C241E]">
                        {stage.count.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[11px] text-[#7A6C5E] ml-1.5">({pctOfTop}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-[#EFE8DD] border border-[#2C241E]/10 rounded-none overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${stage.count > 0 ? Math.max(4, pctOfTop) : 0}%`,
                        backgroundColor: toneShades[idx % toneShades.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mid-Checkout Drop-Off & Recovery Callout */}
          <div className="bg-[#EFE8DD] border border-[#5C4529]/30 p-3.5 rounded-none grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#5C4529] font-semibold block">
                Mid-Checkout Drop-Offs
              </span>
              <span className="font-['Times_New_Roman',serif] text-lg font-bold text-[#2C241E]">
                {midCheckoutDropOffCount}
              </span>
              <span className="text-[11px] text-[#5A4D41] block">
                Potential: {formatCompactINR(midCheckoutDropOffValue)}
              </span>
            </div>
            <div className="border-l border-[#2C241E]/15 pl-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#5C4529] font-semibold block">
                24h Window Settlement
              </span>
              <span className="font-['Times_New_Roman',serif] text-lg font-bold text-[#2C241E]">
                {windowCompletionRate}%
              </span>
              <span className="text-[11px] text-[#5A4D41] block">
                {recoveredCheckoutCount} sessions recovered
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
