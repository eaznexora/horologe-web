"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  Package,
  ShoppingBag,
  ExternalLink,
  ChevronDown,
  FileText,
  Truck,
  Filter,
  X,
  User,
  CreditCard,
  Building,
} from "lucide-react";
import { formatINR } from "@/lib/currency";
import { normalizeProductImageUrl } from "@/lib/imageUrl";

interface OrderItemData {
  timepieceId?: string;
  name: string;
  brand: string;
  model: string;
  reference: string;
  price: number;
  image: string;
  hsnCode?: string;
  quantity?: number;
}

interface OrderRecord {
  _id: string;
  orderNumber: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  customerGstin?: string;
  customerPan?: string;
  panNumber?: string;
  paymentStatus?: string;
  orderStatus?: string;
  paymentMethod?: string;
  utrNumber?: string;
  paidAt?: string;
  virtualAccountNumber?: string;
  virtualAccountIfsc?: string;
  customerSnapshot: {
    name: string;
    email: string;
    phone: string;
  };
  shippingAddress: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  financials: {
    subtotal: number;
    tax: number;
    discountAmount?: number;
    tcsAmount?: number;
    totalAmount: number;
    currency: string;
  };
  paymentGateway: {
    gateway: string;
    method?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpayVirtualAccountId?: string;
    utrNumber?: string;
    paymentStatus: "pending" | "captured" | "failed" | "PENDING" | "PAID" | "FAILED";
  };
  fulfillmentStatus: "Processing" | "Shipped" | "Delivered" | "Cancelled";
  items: OrderItemData[];
  createdAt: string;
  updatedAt: string;
}

function isOrderCaptured(order: OrderRecord): boolean {
  const topStatus = String(order.paymentStatus || "").toUpperCase();
  if (topStatus === "PAID") return true;
  if (topStatus === "PENDING" || topStatus === "FAILED") return false;
  return String(order.paymentGateway?.paymentStatus || "").toLowerCase() === "captured";
}

interface OrderMetrics {
  total: number;
  capturedCount: number;
  pendingCount: number;
  deliveredCount: number;
}

function formatDate(iso?: string | null): string {
  if (!iso) return "--";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "--";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "--";
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [metrics, setMetrics] = useState<OrderMetrics>({
    total: 0,
    capturedCount: 0,
    pendingCount: 0,
    deliveredCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("all");
  const [sort, setSort] = useState("newest");

  // Selected Order for Detail Drawer Modal
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [confirmUtrInput, setConfirmUtrInput] = useState("");
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const fetchOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);
      if (fulfillmentStatus !== "all") params.set("fulfillmentStatus", fulfillmentStatus);
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setOrders(data.orders || []);
          if (data.metrics) setMetrics(data.metrics);
        }
      }
    } catch (err) {
      console.error("Failed to load admin orders:", err);
    } finally {
      setIsLoading(false);
    }
  }, [search, paymentStatus, fulfillmentStatus, sort]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleUpdateFulfillment = async (orderId: string, newStatus: string) => {
    try {
      setIsUpdatingStatus(true);
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fulfillmentStatus: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Fulfillment updated to ${newStatus}`);
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, fulfillmentStatus: newStatus as any } : o))
        );
        if (selectedOrder && selectedOrder._id === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, fulfillmentStatus: newStatus as any } : null));
        }
      } else {
        showToast(data.error || "Failed to update status");
      }
    } catch {
      showToast("Network error updating status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleConfirmPaymentReceived = async (order: OrderRecord) => {
    try {
      setIsConfirmingPayment(true);
      const res = await fetch(`/api/admin/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmPayment: true,
          paymentStatus: "captured",
          utrNumber: confirmUtrInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        const updatedOrder = data.order as OrderRecord;
        setOrders((prev) => prev.map((o) => (o._id === order._id ? updatedOrder : o)));
        setSelectedOrder(updatedOrder);
        setMetrics((prev) => ({
          ...prev,
          capturedCount: prev.capturedCount + (isOrderCaptured(order) ? 0 : 1),
          pendingCount: Math.max(0, prev.pendingCount - (isOrderCaptured(order) ? 0 : 1)),
        }));
        setConfirmUtrInput("");
        showToast(`Payment confirmed for #${order.orderNumber}. Timepiece marked ACQUIRED.`);
      } else {
        showToast(data.error || "Failed to confirm payment");
      }
    } catch {
      showToast("Network error confirming payment");
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#2C241E] text-[#FAF6F0] px-4 py-2.5 text-xs font-medium shadow-xl border border-[#5C4529] rounded-none animate-in fade-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* 1. Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-[26px] lg:text-[30px] font-semibold text-[#2C241E] leading-tight">
            Vault Orders &amp; Tax Invoices
          </h1>
          <p className="text-xs text-[#7A6C5E] mt-1">
            Real-time client reservations, Razorpay escrow settlements, and statutory Tax Invoices.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          disabled={isLoading}
          className="inline-flex items-center gap-2 bg-[#FAF6F0] border border-[#D4C6B3] hover:border-[#5C4529] text-[#2C241E] px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer self-start sm:self-auto shadow-2xs"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-[#5C4529]" : "text-[#5C4529]"} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* 2. 4 KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Orders */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-none p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#7A6C5E]">
              Total Vault Reservations
            </span>
            <div className="w-8 h-8 bg-[#5C4529]/10 text-[#5C4529] flex items-center justify-center">
              <ShoppingBag size={16} />
            </div>
          </div>
          <div className="font-serif text-2xl font-bold text-[#2C241E] font-['Times_New_Roman',serif]">
            {metrics.total}
          </div>
          <span className="text-[10px] text-[#8C7A6B] mt-1 block">
            All-time client transactions
          </span>
        </div>

        {/* Metric 2: Captured / Settled */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-none p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#7A6C5E]">
              Settled / Captured
            </span>
            <div className="w-8 h-8 bg-[#2F6B3D]/10 text-[#2F6B3D] flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="font-serif text-2xl font-bold text-[#2C241E] font-['Times_New_Roman',serif]">
            {metrics.capturedCount}
          </div>
          <span className="text-[10px] text-[#2F6B3D] font-medium mt-1 block">
            Confirmed online / escrow payments
          </span>
        </div>

        {/* Metric 3: Pending Escrow / RTGS */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-none p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#7A6C5E]">
              Pending Settlements
            </span>
            <div className="w-8 h-8 bg-[#8C6D46]/10 text-[#8C6D46] flex items-center justify-center">
              <Clock size={16} />
            </div>
          </div>
          <div className="font-serif text-2xl font-bold text-[#2C241E] font-['Times_New_Roman',serif]">
            {metrics.pendingCount}
          </div>
          <span className="text-[10px] text-[#8C6D46] mt-1 block">
            Awaiting bank RTGS / NEFT verification
          </span>
        </div>

        {/* Metric 4: Armored Courier Deliveries */}
        <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-none p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#7A6C5E]">
              Armored Deliveries
            </span>
            <div className="w-8 h-8 bg-[#5C4529]/10 text-[#5C4529] flex items-center justify-center">
              <Truck size={16} />
            </div>
          </div>
          <div className="font-serif text-2xl font-bold text-[#2C241E] font-['Times_New_Roman',serif]">
            {metrics.deliveredCount}
          </div>
          <span className="text-[10px] text-[#5C4529] mt-1 block">
            Successfully hand-delivered to patrons
          </span>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-none p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative md:col-span-2">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order #, Inv #57, Client Name, GSTIN, PAN, Email, Watch..."
              className="w-full bg-[#FAF6F0] border border-[#D4C6B3] pl-10 pr-4 py-2.5 text-xs text-[#2C241E] placeholder:text-[#9E8D7E] rounded-none outline-none focus:border-[#5C4529]"
            />
          </div>

          {/* Payment Status Dropdown */}
          <div>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full bg-[#FAF6F0] border border-[#D4C6B3] px-3.5 py-2.5 text-xs text-[#2C241E] rounded-none outline-none focus:border-[#5C4529] cursor-pointer"
            >
              <option value="all">All Payment Statuses</option>
              <option value="captured">Captured / Paid</option>
              <option value="pending">Pending Escrow</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          {/* Fulfillment Status Dropdown */}
          <div>
            <select
              value={fulfillmentStatus}
              onChange={(e) => setFulfillmentStatus(e.target.value)}
              className="w-full bg-[#FAF6F0] border border-[#D4C6B3] px-3.5 py-2.5 text-xs text-[#2C241E] rounded-none outline-none focus:border-[#5C4529] cursor-pointer"
            >
              <option value="all">All Fulfillment</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Orders Table Card */}
      <div className="bg-white/45 backdrop-blur-xl border border-white/70 rounded-none p-5 sm:p-6 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#D4C6B3]">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#2C241E]">
              Vault Order Ledger
            </h2>
            <p className="text-[11px] text-[#7A6C5E]">
              Showing {orders.length} order records with synchronized Tax Invoices.
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-[#7A6C5E]">
              <RefreshCw size={20} className="animate-spin mx-auto text-[#5C4529] mb-2" />
              <span>Scanning Vault Ledger...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 text-center text-[#7A6C5E]">
              <p className="font-serif text-base text-[#2C241E] mb-1">No orders found</p>
              <p className="text-xs">No records matched your search or active filter selection.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[900px] border-collapse">
              <thead>
                <tr className="border-b border-[#D4C6B3] text-[10px] uppercase font-mono tracking-wider text-[#7A6C5E] bg-[#FAF6F0]/40">
                  <th className="py-3 px-3">ORDER / INVOICE REF</th>
                  <th className="py-3 px-3">CLIENT &amp; GSTIN</th>
                  <th className="py-3 px-3">TIMEPIECE DETAILS</th>
                  <th className="py-3 px-3">INVESTMENT (INR)</th>
                  <th className="py-3 px-3">PAYMENT</th>
                  <th className="py-3 px-3">FULFILLMENT</th>
                  <th className="py-3 px-3 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4C6B3]/60">
                {orders.map((order) => {
                  const firstItem = order.items?.[0];
                  const invoiceDisplay = order.invoiceNumber ? `INV #${order.invoiceNumber}` : "INV PENDING";

                  return (
                    <tr key={order._id} className="hover:bg-[#FAF6F0]/60 transition-colors">
                      {/* Column 1: Order Ref & Invoice # */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-1">
                          <span className="font-mono text-xs font-semibold text-[#2C241E] block">
                            {order.orderNumber}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-block bg-[#5C4529]/15 text-[#5C4529] border border-[#5C4529]/30 text-[9px] uppercase tracking-wider font-mono font-bold px-1.5 py-0.5 rounded-none">
                              {invoiceDisplay}
                            </span>
                            <span className="text-[10px] text-[#8C7A6B] font-['Times_New_Roman',serif]">
                              {formatDate(order.createdAt)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Client & GSTIN */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-0.5">
                          <span className="font-semibold text-xs text-[#2C241E] block">
                            {order.customerSnapshot?.name}
                          </span>
                          <span className="text-[11px] text-[#7A6C5E] block font-mono">
                            {order.customerSnapshot?.email}
                          </span>
                          {order.customerGstin ? (
                            <span className="text-[10px] text-[#5C4529] block font-mono font-semibold">
                              GSTIN: {order.customerGstin}
                            </span>
                          ) : order.customerPan ? (
                            <span className="text-[10px] text-[#2C241E] block font-mono font-semibold">
                              PAN: {order.customerPan}
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Column 3: Timepiece Item */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 bg-[#FAF6F0] border border-[#D4C6B3] shrink-0 p-0.5 flex items-center justify-center">
                            <img
                              src={normalizeProductImageUrl(firstItem?.image)}
                              alt={firstItem?.name || "Timepiece"}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                const target = e.currentTarget;
                                if (!target.dataset.fallbackApplied) {
                                  target.dataset.fallbackApplied = "true";
                                  target.src = "/logo.png";
                                }
                              }}
                            />
                          </div>
                          <div className="min-w-0 max-w-[200px]">
                            <span className="font-serif text-xs font-semibold text-[#2C241E] block truncate">
                              {firstItem?.name || "Haute Horlogerie"}
                            </span>
                            <span className="text-[10px] text-[#8C7A6B] block truncate font-mono">
                              Ref {firstItem?.reference || "HR-VAULT"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Column 4: Investment Total */}
                      <td className="py-3.5 px-3">
                        <span className="font-serif font-bold text-sm text-[#2C241E] font-['Times_New_Roman',serif]">
                          {formatINR(order.financials?.totalAmount, true)}
                        </span>
                      </td>

                      {/* Column 5: Payment Status */}
                      <td className="py-3.5 px-3">
                        {isOrderCaptured(order) ? (
                          <span className="inline-flex items-center gap-1 bg-[#2F6B3D]/10 text-[#2F6B3D] border border-[#2F6B3D]/30 text-[10px] font-semibold px-2 py-0.5 rounded-none uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2F6B3D]" />
                            <span>Settled</span>
                          </span>
                        ) : String(order.paymentGateway?.paymentStatus || "").toLowerCase() === "failed" ? (
                          <span className="inline-flex items-center gap-1 bg-[#7A6C5E]/10 text-[#7A6C5E] border border-[#7A6C5E]/30 text-[10px] font-semibold px-2 py-0.5 rounded-none uppercase">
                            <span>Failed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-[#8C6D46]/10 text-[#8C6D46] border border-[#8C6D46]/30 text-[10px] font-semibold px-2 py-0.5 rounded-none uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8C6D46]" />
                            <span>Escrow Pending</span>
                          </span>
                        )}
                      </td>

                      {/* Column 6: Fulfillment Status Selector */}
                      <td className="py-3.5 px-3">
                        <select
                          value={order.fulfillmentStatus}
                          onChange={(e) => handleUpdateFulfillment(order._id, e.target.value)}
                          className="bg-[#FAF6F0] border border-[#D4C6B3] text-[11px] font-medium text-[#2C241E] px-2 py-1 rounded-none outline-none focus:border-[#5C4529] cursor-pointer"
                        >
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                      {/* Column 7: Actions */}
                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Tax Invoice Direct Action */}
                          <a
                            href={`/invoice/${order.orderNumber}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded-none inline-flex items-center gap-1 transition-colors shadow-2xs"
                            title="View / Print Tax Invoice"
                          >
                            <FileText size={12} />
                            <span>Tax Invoice</span>
                          </a>

                          {/* Quick Confirm Payment trigger for pending RTGS/NEFT orders */}
                          {!isOrderCaptured(order) &&
                            String(order.paymentGateway?.paymentStatus || "").toLowerCase() !== "failed" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmUtrInput(order.utrNumber || "");
                                  setSelectedOrder(order);
                                }}
                                className="border border-[#5C4529] bg-[#EFE8DD] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-[#5C4529] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer"
                                title="Verify & Confirm RTGS/NEFT Wire Transfer Received"
                              >
                                Confirm Payment
                              </button>
                            )}

                          {/* Quick Inspect Drawer Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmUtrInput(order.utrNumber || "");
                              setSelectedOrder(order);
                            }}
                            className="border border-[#D4C6B3] hover:border-[#5C4529] bg-[#FAF6F0] text-[#2C241E] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded-none transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 5. Order Detail Drawer Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#2C241E]/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#FAF6F0] border border-[#D4C6B3] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative rounded-none">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#D4C6B3] pb-3 mb-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#5C4529] font-bold block">
                  ORDER ARCHIVE RECORD
                </span>
                <h3 className="font-serif text-xl font-bold text-[#2C241E]">
                  {selectedOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-[#7A6C5E] hover:text-[#2C241E] p-1.5 cursor-pointer rounded-none"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-4 text-xs">
              {/* Invoice & Payment Highlight */}
              <div className="bg-[#FFFFFF] border border-[#D4C6B3] p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-[#8C7A6B] uppercase text-[10px] block">Sequential Invoice No:</span>
                  <span className="font-serif font-bold text-sm text-[#5C4529]">
                    {selectedOrder.invoiceNumber ? `INV #${selectedOrder.invoiceNumber}` : "Pending"}
                  </span>
                </div>
                <div>
                  <span className="text-[#8C7A6B] uppercase text-[10px] block">Total Amount:</span>
                  <span className="font-serif font-bold text-sm text-[#2C241E] font-['Times_New_Roman',serif]">
                    {formatINR(selectedOrder.financials?.totalAmount, true)}
                  </span>
                </div>
                <div>
                  <span className="text-[#8C7A6B] uppercase text-[10px] block">Payment Gateway:</span>
                  <span className="font-mono text-xs text-[#2C241E]">
                    {selectedOrder.paymentGateway?.gateway} ({isOrderCaptured(selectedOrder) ? "captured" : selectedOrder.paymentGateway?.paymentStatus || "pending"})
                  </span>
                  {(selectedOrder.utrNumber || selectedOrder.paymentGateway?.utrNumber) && (
                    <span className="font-mono text-[10px] text-[#5C4529] font-semibold block mt-0.5">
                      UTR: {selectedOrder.utrNumber || selectedOrder.paymentGateway?.utrNumber}
                    </span>
                  )}
                </div>
              </div>

              {/* Manual Wire Settlement Verification Action (Only for Pending Orders) */}
              {!isOrderCaptured(selectedOrder) &&
                String(selectedOrder.paymentGateway?.paymentStatus || "").toLowerCase() !== "failed" && (
                  <div className="bg-[#EFE8DD] border border-[#5C4529] p-4 space-y-3 rounded-none">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-[#5C4529] block">
                          24H PAYMENT WINDOW • AWAITING SETTLEMENT
                        </span>
                        <p className="text-xs text-[#2C241E] mt-0.5 leading-relaxed">
                          Confirm once the RTGS / NEFT wire transfer has cleared in the Horologe Royale bank ledger. This marks the timepiece <span className="font-semibold">ACQUIRED</span> and logs <span className="font-semibold">Payment Captured</span>.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        type="text"
                        value={confirmUtrInput}
                        onChange={(e) => setConfirmUtrInput(e.target.value.toUpperCase())}
                        placeholder="Optional Bank UTR / Reference (e.g. HDFCR52026...)"
                        className="flex-1 bg-[#FAF6F0] border border-[#D4C6B3] focus:border-[#5C4529] px-3 py-2 text-xs font-mono text-[#2C241E] placeholder:text-[#9E8D7E] rounded-none outline-none"
                      />
                      <button
                        type="button"
                        disabled={isConfirmingPayment}
                        onClick={() => handleConfirmPaymentReceived(selectedOrder)}
                        className="bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-none inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
                      >
                        <CheckCircle2 size={14} />
                        <span>{isConfirmingPayment ? "Confirming..." : "Confirm Payment Received"}</span>
                      </button>
                    </div>
                  </div>
                )}

              {/* Client & GSTIN */}
              <div className="bg-[#FFFFFF] border border-[#D4C6B3] p-3.5 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#5C4529] block">
                  Client &amp; Shipping Destination
                </span>
                <p className="font-bold text-sm text-[#2C241E]">{selectedOrder.customerSnapshot?.name}</p>
                <p className="text-[#554A40]">
                  {selectedOrder.shippingAddress?.line1}, {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} - {selectedOrder.shippingAddress?.postalCode}
                </p>
                <p className="text-[#554A40] font-mono">
                  Tel: {selectedOrder.customerSnapshot?.phone} | Email: {selectedOrder.customerSnapshot?.email}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 pt-1 border-t border-[#EFE8DD] text-xs">
                  {selectedOrder.customerGstin ? (
                    <p className="text-[#5C4529] font-mono font-bold">
                      GSTIN: {selectedOrder.customerGstin}
                    </p>
                  ) : (
                    <p className="text-[#8C7A6B] font-mono text-[11px]">
                      GSTIN: Unregistered Consumer
                    </p>
                  )}
                  {(selectedOrder.customerPan || (selectedOrder.customerGstin && selectedOrder.customerGstin.length === 15)) && (
                    <p className="text-[#2C241E] font-mono font-bold">
                      PAN: {selectedOrder.customerPan || selectedOrder.customerGstin?.substring(2, 12)}
                    </p>
                  )}
                </div>
              </div>

              {/* Items List */}
              <div className="border border-[#D4C6B3] bg-[#FFFFFF] p-3.5">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#5C4529] block mb-2">
                  Acquired Timepieces
                </span>
                <div className="space-y-2">
                  {selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between border-b border-[#EFE8DD] pb-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={normalizeProductImageUrl(it.image)}
                          alt={it.name}
                          className="w-10 h-10 object-contain border border-[#EFE8DD]"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.dataset.fallbackApplied) {
                              target.dataset.fallbackApplied = "true";
                              target.src = "/logo.png";
                            }
                          }}
                        />
                        <div>
                          <p className="font-serif font-bold text-[#2C241E]">{it.name}</p>
                          <p className="text-[10px] font-mono text-[#8C7A6B]">
                            Ref {it.reference || "HR-VAULT"} · HSN {it.hsnCode || "910121"}
                          </p>
                        </div>
                      </div>
                      <span className="font-serif font-bold text-[#2C241E] font-['Times_New_Roman',serif]">
                        {formatINR(it.price, true)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between border-t border-[#D4C6B3] pt-4 mt-6">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#7A6C5E]">Fulfillment:</span>
                <select
                  value={selectedOrder.fulfillmentStatus}
                  onChange={(e) => handleUpdateFulfillment(selectedOrder._id, e.target.value)}
                  className="bg-[#FFFFFF] border border-[#D4C6B3] text-xs font-semibold text-[#2C241E] px-2.5 py-1.5 outline-none focus:border-[#5C4529] rounded-none cursor-pointer"
                >
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/invoice/${selectedOrder.orderNumber}?download=true`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-none inline-flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <FileText size={13} />
                  <span>Download / Print Tax Invoice</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
