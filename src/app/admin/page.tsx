import React from "react";
import Link from "next/link";
import {
  Coins,
  Watch,
  ShoppingBag,
  Search,
  ArrowRight,
  Package,
} from "lucide-react";
import { connectToDatabase } from "@/lib/mongodb";
import { Timepiece } from "@/models/Timepiece";
import { Order } from "@/models/Order";
import { Inquiry } from "@/models/Inquiry";
import { formatINR } from "@/lib/currency";
import LiveTrafficCard from "@/components/admin/LiveTrafficCard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Executive Dashboard | HOROLOGE ROYALE",
  description: "Executive inventory valuation, orders, clients, and sourcing portal.",
};

interface DashboardMetrics {
  activeValuation: number;
  totalCatalogValuation: number;
  activeCount: number;
  soldCount: number;
  draftCount: number;
  totalTimepiecesCount: number;
  pendingOrdersCount: number;
  totalOrdersCount: number;
  bespokeSourcingCount: number;
  openSourcingCount: number;
}

async function getDashboardMetrics(): Promise<DashboardMetrics> {
  try {
    await connectToDatabase();

    const [
      timepieceStats,
      totalOrdersCount,
      pendingOrdersCount,
      bespokeSourcingCount,
      openSourcingCount,
    ] = await Promise.all([
      Timepiece.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            valuation: {
              $sum: {
                $cond: [{ $gt: ["$price", 0] }, "$price", 0],
              },
            },
          },
        },
      ]),
      Order.countDocuments({}),
      Order.countDocuments({
        orderStatus: { $nin: ["CANCELLED", "DELIVERED"] },
        fulfillmentStatus: { $nin: ["Delivered", "Cancelled"] },
        $or: [
          { orderStatus: "PENDING" },
          { fulfillmentStatus: "Processing" },
          { paymentStatus: { $in: ["PENDING", "pending"] } },
        ],
      }),
      Inquiry.countDocuments({ type: "bespoke_sourcing" }),
      Inquiry.countDocuments({
        type: "bespoke_sourcing",
        status: { $in: ["new", "in_review"] },
      }),
    ]);

    let activeCount = 0;
    let soldCount = 0;
    let draftCount = 0;
    let activeValuation = 0;
    let totalCatalogValuation = 0;

    for (const row of timepieceStats) {
      const status = String(row._id || "");
      const count = Number(row.count) || 0;
      const val = Number(row.valuation) || 0;
      totalCatalogValuation += val;

      if (status === "active") {
        activeCount += count;
        activeValuation += val;
      } else if (status === "sold") {
        soldCount += count;
      } else if (status === "draft") {
        draftCount += count;
      }
    }

    const totalTimepiecesCount = activeCount + soldCount + draftCount;

    return {
      activeValuation,
      totalCatalogValuation,
      activeCount,
      soldCount,
      draftCount,
      totalTimepiecesCount,
      pendingOrdersCount,
      totalOrdersCount,
      bespokeSourcingCount,
      openSourcingCount,
    };
  } catch (error) {
    console.error("[ADMIN_DASHBOARD_METRICS_ERROR]:", error);
    return {
      activeValuation: 0,
      totalCatalogValuation: 0,
      activeCount: 0,
      soldCount: 0,
      draftCount: 0,
      totalTimepiecesCount: 0,
      pendingOrdersCount: 0,
      totalOrdersCount: 0,
      bespokeSourcingCount: 0,
      openSourcingCount: 0,
    };
  }
}

export default async function AdminDashboardPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-6">
      {/* 1. 4 KPI Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Vault Valuation */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-2xl p-5 shadow-[0_8px_24px_rgba(80,60,40,0.04)] flex flex-col justify-between hover:border-white/95 transition-all">
          <div>
            <div className="w-9 h-9 rounded-xl bg-[#DECFC0] flex items-center justify-center text-[#5C4529] mb-3 shadow-2xs">
              <Coins size={17} />
            </div>
            <span className="text-xs text-[#7A6C5E] font-medium block">
              Total Vault Valuation
            </span>
            <div className="font-serif text-[24px] lg:text-[26px] font-semibold text-[#2C241E] my-1 leading-snug">
              {formatINR(metrics.activeValuation, false)}
            </div>
          </div>
          <div className="pt-2">
            <span className="text-[11px] text-[#7A6C5E] font-normal block">
              {metrics.activeCount.toLocaleString("en-IN")} active ·{" "}
              {formatINR(metrics.totalCatalogValuation, false)} total catalog
            </span>
          </div>
        </div>

        {/* Card 2: Active Timepieces */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-2xl p-5 shadow-[0_8px_24px_rgba(80,60,40,0.04)] flex flex-col justify-between hover:border-white/95 transition-all">
          <div>
            <div className="w-9 h-9 rounded-xl bg-[#DECFC0] flex items-center justify-center text-[#5C4529] mb-3 shadow-2xs">
              <Watch size={17} />
            </div>
            <span className="text-xs text-[#7A6C5E] font-medium block">
              Active Timepieces
            </span>
            <div className="font-serif text-[24px] lg:text-[26px] font-semibold text-[#2C241E] my-1 leading-snug">
              {metrics.activeCount.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="pt-2">
            <span className="text-[11px] text-[#7A6C5E] font-normal block">
              {metrics.totalTimepiecesCount.toLocaleString("en-IN")} total in vault ·{" "}
              {metrics.soldCount.toLocaleString("en-IN")} sold
              {metrics.draftCount > 0
                ? ` · ${metrics.draftCount.toLocaleString("en-IN")} draft`
                : ""}
            </span>
          </div>
        </div>

        {/* Card 3: Pending Orders */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-2xl p-5 shadow-[0_8px_24px_rgba(80,60,40,0.04)] flex flex-col justify-between hover:border-white/95 transition-all">
          <div>
            <div className="w-9 h-9 rounded-xl bg-[#DECFC0] flex items-center justify-center text-[#5C4529] mb-3 shadow-2xs">
              <ShoppingBag size={17} />
            </div>
            <span className="text-xs text-[#7A6C5E] font-medium block">
              Pending Orders
            </span>
            <div className="font-serif text-[24px] lg:text-[26px] font-semibold text-[#2C241E] my-1 leading-snug">
              {metrics.pendingOrdersCount.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="pt-2">
            <span className="text-[11px] text-[#7A6C5E] font-normal block">
              {metrics.totalOrdersCount.toLocaleString("en-IN")} total orders
            </span>
          </div>
        </div>

        {/* Card 4: Sourcing Requests */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-2xl p-5 shadow-[0_8px_24px_rgba(80,60,40,0.04)] flex flex-col justify-between hover:border-white/95 transition-all">
          <div>
            <div className="w-9 h-9 rounded-xl bg-[#DECFC0] flex items-center justify-center text-[#5C4529] mb-3 shadow-2xs">
              <Search size={17} />
            </div>
            <span className="text-xs text-[#7A6C5E] font-medium block">
              Sourcing Requests
            </span>
            <div className="font-serif text-[24px] lg:text-[26px] font-semibold text-[#2C241E] my-1 leading-snug">
              {metrics.bespokeSourcingCount.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="pt-2">
            <span className="text-[11px] text-[#7A6C5E] font-normal block">
              {metrics.openSourcingCount.toLocaleString("en-IN")} open bespoke dossiers
            </span>
          </div>
        </div>
      </div>

      {/* 2. Live Storefront Traffic Monitor */}
      <LiveTrafficCard />

      {/* 3. Executive Quick Access Gateway */}
      <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-2xl p-6 shadow-[0_8px_24px_rgba(80,60,40,0.04)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#2C241E] text-[#FAF6F0] flex items-center justify-center shrink-0 shadow-sm">
            <Package size={20} />
          </div>
          <div>
            <h3 className="font-serif text-[18px] text-[#2C241E] font-medium leading-snug">
              Product List & Vault Records
            </h3>
            <p className="text-xs text-[#7A6C5E] mt-0.5">
              Access the complete inventory catalog, stock status filters, and timepiece reference details.
            </p>
          </div>
        </div>

        <Link
          href="/admin/products"
          className="bg-[#2C241E] hover:bg-[#1E1814] text-[#FAF6F0] text-xs font-medium px-5 py-2.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-sm shrink-0"
        >
          <span>Open Product List</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
