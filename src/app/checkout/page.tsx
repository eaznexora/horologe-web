"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { normalizeProductImageUrl } from "@/lib/imageUrl";
import {
  ShieldCheck,
  Truck,
  Headphones,
  Check,
  ArrowRight,
  Package,
  CreditCard,
  CheckCircle2,
  Loader2,
  Plus,
  FileText,
  Clock,
  X,
  Copy,
  CheckCheck,
  Building2,
  Lock,
  RefreshCw,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

// Currency Formatter for INR
function formatINR(val: number): string {
  return "₹" + val.toLocaleString("en-IN");
}

interface TimepieceCheckoutItem {
  id?: string;
  slug: string;
  name: string;
  brand: string;
  model?: string;
  reference?: string;
  price: number;
  conditionBadge?: string;
  image: string;
}

interface SavedAddress {
  _id?: string;
  tag?: string;
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slugParam = searchParams.get("slug");

  // State: Authenticated Collector Profile
  const [user, setUser] = useState<any>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressIndex, setSelectedAddressIndex] = useState<number>(0);
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);

  // State: Form Inputs
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [customerGstin, setCustomerGstin] = useState("");
  const [customerPan, setCustomerPan] = useState("");

  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [addressCity, setAddressCity] = useState("Mumbai");
  const [addressState, setAddressState] = useState("Maharashtra");
  const [addressPostalCode, setAddressPostalCode] = useState("400001");
  const [addressCountry, setAddressCountry] = useState("India");

  // State: Billing Address (Invoice To)
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingName, setBillingName] = useState("");
  const [billingLine1, setBillingLine1] = useState("");
  const [billingLine2, setBillingLine2] = useState("");
  const [billingCity, setBillingCity] = useState("Mumbai");
  const [billingState, setBillingState] = useState("Maharashtra");
  const [billingPostalCode, setBillingPostalCode] = useState("400001");
  const [billingCountry, setBillingCountry] = useState("India");

  // State: Dedicated Logistics & Payment (High-Ticket Smart Collect Virtual Account)
  const deliveryOption = "courier";
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"rtgs_neft" | "concierge_deposit">("rtgs_neft");
  const [virtualAccount, setVirtualAccount] = useState<any>(null);
  const [activeOrderNumber, setActiveOrderNumber] = useState<string | null>(null);
  const [orderPaid, setOrderPaid] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(86400);

  // State: Timepiece Item
  const [timepiece, setTimepiece] = useState<TimepieceCheckoutItem | null>(null);
  const [isLoadingTimepiece, setIsLoadingTimepiece] = useState(true);
  const [isSoldOut, setIsSoldOut] = useState(false);
  const [soldWatchName, setSoldWatchName] = useState("");

  // Interaction State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);

  // Helper: One-click copy
  const copyToClipboard = (text: string, fieldName: string) => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2500);
    }
  };

  // Helper: Manual Settlement Polling Check
  const checkManualSettlement = async () => {
    if (!activeOrderNumber) return;
    setIsCheckingStatus(true);
    try {
      const res = await fetch(`/api/orders?orderNumber=${encodeURIComponent(activeOrderNumber)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.order) {
          const status = String(data.order.paymentStatus || "").toUpperCase();
          if (status === "PAID" || status === "CAPTURED") {
            setOrderPaid(true);
            setConfirmedOrder({
              ...data.order,
              customerSnapshot: { name: contactName, email: contactEmail, phone: contactPhone },
              financials: { totalAmount: data.order.totalAmount || (timepiece?.price ? Math.round(timepiece.price * 1.03) : 0) },
            });
          }
        }
      }
    } catch (err) {
      console.warn("Manual settlement check error:", err);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  // Helper: Format countdown HH:MM:SS
  const formatCountdown = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Live countdown timer for active virtual account
  useEffect(() => {
    if (!virtualAccount) return;
    const timer = setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [virtualAccount]);

  // Background polling every 5s for order status when virtual account is displayed
  useEffect(() => {
    if (!virtualAccount || !activeOrderNumber || orderPaid) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders?orderNumber=${encodeURIComponent(activeOrderNumber)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.order) {
            const status = String(data.order.paymentStatus || "").toUpperCase();
            if (status === "PAID" || status === "CAPTURED") {
              setOrderPaid(true);
              setConfirmedOrder({
                ...data.order,
                customerSnapshot: { name: contactName, email: contactEmail, phone: contactPhone },
                financials: { totalAmount: data.order.totalAmount || (timepiece?.price ? Math.round(timepiece.price * 1.03) : 0) },
              });
              clearInterval(pollInterval);
            }
          }
        }
      } catch (err) {
        console.warn("Order polling tick:", err);
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [virtualAccount, activeOrderNumber, orderPaid, contactName, contactEmail, contactPhone, timepiece]);

  // 1. Fetch authenticated user if available
  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.status === 403) {
          const data = await res.json();
          if (data.blocked) {
            setFormError("Your vault privileges have been suspended by the Concierge Directorate. Timepiece reservations are locked.");
            return;
          }
        }
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            if (data.user.status === 'blocked') {
              setFormError("Your vault privileges have been suspended by the Concierge Directorate. Timepiece reservations are locked.");
              return;
            }
            setUser(data.user);
            setContactName(data.user.name || "");
            setContactEmail(data.user.email || "");
            setContactPhone(data.user.phone || "");

            if (Array.isArray(data.user.addresses) && data.user.addresses.length > 0) {
              setSavedAddresses(data.user.addresses);
              const defaultIdx = data.user.addresses.findIndex((a: any) => a.isDefault);
              setSelectedAddressIndex(defaultIdx >= 0 ? defaultIdx : 0);
            } else {
              setIsAddingNewAddress(true);
            }
          }
        } else {
          setIsAddingNewAddress(true);
        }
      } catch {
        setIsAddingNewAddress(true);
      }
    }
    loadUser();
  }, []);

  // 2. Fetch Timepiece by slug or fallback to bag
  useEffect(() => {
    async function loadTimepiece() {
      setIsLoadingTimepiece(true);
      setIsSoldOut(false);
      setSoldWatchName("");

      if (slugParam) {
        try {
          const res = await fetch(`/api/timepiece/${encodeURIComponent(slugParam)}`);
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.timepiece) {
              const tp = data.timepiece;
              if (String(tp.status).toLowerCase() === "sold") {
                setIsSoldOut(true);
                setSoldWatchName(tp.name || "Curated Timepiece");
                setTimepiece(null);
                setIsLoadingTimepiece(false);
                return;
              }
              setTimepiece({
                id: tp._id,
                slug: tp.slug,
                name: tp.name,
                brand: tp.tagline || (typeof tp.category === "object" ? tp.category?.name : "Horologe Royale"),
                model: tp.name,
                reference: tp.keySpecs?.[0]?.value || tp.slug.toUpperCase(),
                price: Number(tp.price) || 2000000,
                conditionBadge: tp.conditionBadge || "Certified Pre-Owned",
                image: normalizeProductImageUrl(tp.images?.[0] || "/assets/Rolex Daytona.png"),
              });
              setIsLoadingTimepiece(false);
              return;
            }
          }
        } catch (err) {
          console.error("Failed to load timepiece by slug:", err);
        }
      }

      // Check localStorage bag
      if (typeof window !== "undefined") {
        try {
          const bagData = localStorage.getItem("horologe_bag");
          if (bagData) {
            const parsed = JSON.parse(bagData);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const first = parsed[0];
              setTimepiece({
                id: first.id,
                slug: first.slug || "cosmograph-daytona",
                name: first.name || first.model || "Cosmograph Daytona",
                brand: first.brand || "Rolex",
                model: first.model,
                reference: first.reference || "116508",
                price: Number(first.price) || 2000000,
                conditionBadge: first.conditionBadge || "Certified Vault Grade",
                image: normalizeProductImageUrl(first.image || "/assets/Rolex Daytona.png"),
              });
              setIsLoadingTimepiece(false);
              return;
            }
          }
        } catch {
          // ignore
        }
      }

      // If no valid slug and bag is empty, do not inject dummy fallback
      setTimepiece(null);
      setIsLoadingTimepiece(false);
    }

    loadTimepiece();
  }, [slugParam]);

  // Financial Ledger Math
  const subtotal = timepiece?.price || 0;
  // 3% Luxury Horology GST Rate in India
  const tax = Math.round(subtotal * 0.03);
  const totalAmount = subtotal + tax;

  // 3. Debounced Abandoned Checkout Tracking
  useEffect(() => {
    const hasIdentity = Boolean(user?._id || contactEmail.trim() || contactPhone.trim() || contactName.trim());
    if (!timepiece || !hasIdentity) return;

    let sessionKey = "";
    if (typeof window !== "undefined") {
      sessionKey = localStorage.getItem("horologe_checkout_session") || "";
      if (!sessionKey) {
        sessionKey = user?._id
          ? `user_${user._id}`
          : `guest_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem("horologe_checkout_session", sessionKey);
      }
    }

    const timer = setTimeout(async () => {
      try {
        await fetch("/api/checkout/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionKey,
            userId: user?._id || null,
            customerName: contactName.trim() || user?.name || "Anonymous Collector",
            customerEmail: contactEmail.trim().toLowerCase() || user?.email || "",
            customerPhone: contactPhone.trim() || user?.phone || "",
            timepieceId: timepiece.id || null,
            timepieceSlug: timepiece.slug || slugParam || "",
            timepieceTitle: timepiece.name || "",
            timepieceBrand: timepiece.brand || "",
            timepieceReference: timepiece.reference || "",
            timepieceImage: timepiece.image || "",
            timepiecePrice: timepiece.price || 0,
            shippingCity: addressCity.trim() || "Mumbai",
            shippingCountry: addressCountry.trim() || "India",
          }),
        });
      } catch (err) {
        console.debug("Checkout activity tracking failed:", err);
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    timepiece,
    user,
    contactName,
    contactEmail,
    contactPhone,
    addressCity,
    addressCountry,
    slugParam,
  ]);

  // Strict Phone KeyDown Validator
  const handlePhoneKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)) return;
    if (!/[0-9+\s-]/.test(e.key)) {
      e.preventDefault();
    }
  };

  // Submit Handler
  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    if (user?.status === 'blocked') {
      setFormError("Your collector privileges have been suspended by the Concierge Directorate. Timepiece acquisitions are locked.");
      return;
    }
    if (!contactName.trim()) {
      setFormError("Please provide your full legal name for authentication.");
      return;
    }
    if (!contactEmail.trim() || !contactEmail.includes("@")) {
      setFormError("Please provide a valid client email address for insured notifications.");
      return;
    }
    if (!contactPhone.trim() || contactPhone.trim().length < 8) {
      setFormError("Please provide a valid contact telephone number with country code.");
      return;
    }

    // KYC & Tax Identification Validation: PAN is mandatory for Rule 114B (≥ ₹2,00,000) or non-GSTIN
    const cleanGstin = customerGstin.trim().toUpperCase();
    const cleanPan = customerPan.trim().toUpperCase();
    const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (totalAmount >= 200000 || !cleanGstin) {
      if (!cleanPan) {
        setFormError("Under Income Tax Rule 114B, a 10-character Indian PAN Number is legally required for transactions of ₹2,00,000 or above.");
        return;
      }
      if (!PAN_REGEX.test(cleanPan)) {
        setFormError("Invalid PAN format. Please enter a valid 10-character Indian PAN (e.g., ABCDE1234F).");
        return;
      }
    }

    if (cleanGstin && !GSTIN_REGEX.test(cleanGstin)) {
      setFormError("Invalid GSTIN format. Must be 15 characters (e.g. 27ABCDE1234F1Z5).");
      return;
    }

    let resolvedShipping: SavedAddress;

    if (!isAddingNewAddress && savedAddresses.length > 0 && savedAddresses[selectedAddressIndex]) {
      resolvedShipping = savedAddresses[selectedAddressIndex];
    } else {
      if (!addressLine1.trim() || !addressCity.trim() || !addressPostalCode.trim()) {
        setFormError("Please provide complete street address and postal details.");
        return;
      }
      resolvedShipping = {
        name: contactName.trim(),
        line1: addressLine1.trim(),
        line2: addressLine2.trim(),
        city: addressCity.trim(),
        state: addressState.trim(),
        postalCode: addressPostalCode.trim(),
        country: addressCountry.trim(),
        phone: contactPhone.trim(),
      };
    }

    const resolvedBilling = billingSameAsShipping
      ? resolvedShipping
      : {
          name: billingName.trim() || contactName.trim(),
          line1: billingLine1.trim() || addressLine1.trim(),
          line2: billingLine2.trim(),
          city: billingCity.trim() || addressCity.trim(),
          state: billingState.trim() || addressState.trim(),
          postalCode: billingPostalCode.trim() || addressPostalCode.trim(),
          country: billingCountry.trim() || addressCountry.trim(),
          phone: contactPhone.trim(),
        };

    if (!timepiece) {
      setFormError("No certified timepiece selected for acquisition.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payableAmount = selectedPaymentMethod === "concierge_deposit" ? 50000 : totalAmount;

      // Call Razorpay Smart Collect Virtual Account API
      const res = await fetch("/api/payments/razorpay/virtual-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payableAmount,
          customerName: contactName.trim(),
          customerEmail: contactEmail.trim().toLowerCase(),
          customerPhone: contactPhone.trim(),
          panNumber: cleanPan,
          customerGstin: cleanGstin || undefined,
          timepieceTitle: timepiece.name,
          shippingAddress: resolvedShipping,
          billingAddress: resolvedBilling,
          items: [
            {
              timepieceId: timepiece.id,
              name: timepiece.name,
              brand: timepiece.brand,
              model: timepiece.model || timepiece.name,
              reference: timepiece.reference || timepiece.slug,
              price: timepiece.price,
              image: normalizeProductImageUrl(timepiece.image),
            },
          ],
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success || !data.virtualAccount) {
        throw new Error(data.error || "Failed to provision Smart Collect Virtual Account");
      }

      setVirtualAccount(data.virtualAccount);
      setActiveOrderNumber(data.orderNumber);

      // Immediately clear client bag and checkout tracking session
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("horologe_bag");
          localStorage.removeItem("horologe_checkout_session");
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new CustomEvent("horologe_bag_updated"));
        } catch {
          // ignore
        }
      }

      // Smooth scroll to the Virtual Account Desk
      setTimeout(() => {
        const el = document.getElementById("wire-transfer-card");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record vault order";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EDE5DA] text-[#2C241E] flex flex-col justify-between selection:bg-[#5C4529] selection:text-[#FAF6F0]">
      <Header />

      <main className="w-full flex-1 pt-28 sm:pt-32 lg:pt-36 pb-20 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto">
        {/* Page Breadcrumb & Header */}
        <div className="mb-8 border-b border-[#DFCFC0] pb-5">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#8C7A6B] font-medium mb-2">
            <Link href="/" className="hover:text-[#2C241E] transition-colors">
              Vault
            </Link>
            <span>/</span>
            <Link href="/collections" className="hover:text-[#2C241E] transition-colors">
              Timepieces
            </Link>
            <span>/</span>
            <span className="text-[#5C4529]">Private Checkout Desk</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#2C241E] font-normal tracking-tight">
            Certified Vault Acquisition
          </h1>
          <p className="text-xs sm:text-sm text-[#7A6C5E] mt-1 font-light">
            Fully insured armored logistics, verified mechanical provenance, and white-glove escrow clearance.
          </p>
        </div>

        {/* Global Error Notice (Strict Zero-Red Policy) */}
        {formError && (
          <div className="mb-6 p-4 bg-[#EFE8DD]/80 border border-[#5C4529] text-xs text-[#5C4529] font-medium tracking-wide flex items-center gap-2.5 rounded-none animate-in fade-in">
            <span className="font-serif text-sm font-bold text-[#5C4529]">•</span>
            <span>{formError}</span>
          </div>
        )}

        {/* Guard 1: Loading state */}
        {isLoadingTimepiece ? (
          <div className="py-24 text-center">
            <Loader2 size={36} className="animate-spin text-[#5C4529] mx-auto mb-4" />
            <p className="font-serif text-lg text-[#2C241E] uppercase tracking-wider">
              Verifying Vault Provenance...
            </p>
          </div>
        ) : isSoldOut ? (
          /* Guard 2: Timepiece has already been reserved / sold */
          <div className="max-w-2xl mx-auto py-16 px-4 text-center">
            <div className="w-16 h-16 bg-[#FAF6F0] border border-[#5C4529]/40 text-[#5C4529] flex items-center justify-center mx-auto mb-6 rounded-none shadow-xs">
              <Clock size={32} />
            </div>
            <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] block mb-2">
              ACQUISITION STATUS · ALLOCATED
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#2C241E] mb-3 uppercase tracking-wide">
              This Timepiece Has Been Reserved
            </h2>
            <p className="text-sm text-[#7A6C5E] max-w-lg mx-auto leading-relaxed mb-8 font-light">
              {soldWatchName ? `The reference "${soldWatchName}"` : "This master horological reference"} has already been secured and allocated to a private vault. Please explore our active private collections for available certified timepieces.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/collections"
                className="w-full sm:w-auto bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none"
              >
                Explore Curated Timepieces →
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto border border-[#5C4529]/40 hover:bg-[#FAF6F0] text-[#2C241E] px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none"
              >
                Return to Boutique
              </Link>
            </div>
          </div>
        ) : !timepiece && !confirmedOrder ? (
          /* Guard 3: Bag is empty */
          <div className="max-w-2xl mx-auto py-16 px-4 text-center">
            <div className="w-16 h-16 bg-[#FAF6F0] border border-[#5C4529]/40 text-[#5C4529] flex items-center justify-center mx-auto mb-6 rounded-none shadow-xs">
              <Package size={32} />
            </div>
            <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] block mb-2">
              VAULT BAG STATUS · EMPTY
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#2C241E] mb-3 uppercase tracking-wide">
              No Timepiece Selected
            </h2>
            <p className="text-sm text-[#7A6C5E] max-w-lg mx-auto leading-relaxed mb-8 font-light">
              Your acquisition bag is currently empty. Please choose a certified timepiece from our private collections to initiate checkout.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/collections"
                className="w-full sm:w-auto bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none"
              >
                Discover Curated Vaults →
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto border border-[#5C4529]/40 hover:bg-[#FAF6F0] text-[#2C241E] px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none"
              >
                Return to Boutique
              </Link>
            </div>
          </div>
        ) : (
          /* 2-Column Editorial Desk */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* ============================================================= */}
            {/* LEFT COLUMN: 4-STEP PROGRESSION ACCORDION (lg:col-span-8)     */}
            {/* ============================================================= */}
            <div className="lg:col-span-8">
              {virtualAccount ? (
                <>
                  {/* VIRTUAL ACCOUNT WIRE TRANSFER DESK */}
                  <section
                    id="wire-transfer-card"
                    className="bg-[#EFE8DD] border border-[#5C4529] rounded-none p-6 sm:p-8 mb-6 animate-in fade-in duration-300"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#DFCFC0] pb-4 mb-6">
                      <div>
                        <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] block mb-1">
                          DEDICATED RBI-MONITORED ESCROW ACCOUNT
                        </span>
                        <h2 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wider">
                          Wire Transfer Instructions (RTGS / NEFT)
                        </h2>
                        <p className="text-xs text-[#7A6C5E] mt-0.5">
                          Order Reference:{" "}
                          <span className="font-['Times_New_Roman',serif] font-bold text-[#2C241E]">
                            {activeOrderNumber}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 bg-[#FAF6F0] border border-[#5C4529]/40 px-3 py-2 rounded-none self-start sm:self-center">
                        <Clock size={14} className="text-[#5C4529]" />
                        <div className="text-left">
                          <span className="text-[10px] uppercase tracking-wider text-[#8C7A6B] block leading-none">
                            Window Closes In
                          </span>
                          <span className="font-['Times_New_Roman',serif] font-bold text-sm text-[#2C241E] tracking-wider leading-tight">
                            {formatCountdown(countdownSeconds)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Wire Transfer Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                      {/* Beneficiary Name */}
                      <div className="bg-[#FAF6F0] border border-[#DFCFC0] p-4 rounded-none relative">
                        <span className="text-[10px] uppercase tracking-widest text-[#8C7A6B] font-semibold block mb-1">
                          Beneficiary Name
                        </span>
                        <span className="font-semibold text-sm text-[#2C241E] block tracking-wide">
                          {virtualAccount.beneficiaryName || "HOROLOGE ROYALE"}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(virtualAccount.beneficiaryName || "HOROLOGE ROYALE", "beneficiary")}
                          className="mt-2 text-[11px] font-semibold text-[#5C4529] hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === "beneficiary" ? (
                            <>
                              <CheckCheck size={12} className="text-[#5C4529]" />
                              <span>COPIED TO CLIPBOARD</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>COPY BENEFICIARY</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Virtual Account Number */}
                      <div className="bg-[#FAF6F0] border border-[#5C4529] p-4 rounded-none relative">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-widest text-[#8C7A6B] font-semibold block">
                            Dedicated Account Number (Unique)
                          </span>
                          <span className="text-[9px] bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/40 px-1.5 py-0.5 rounded-none font-semibold">
                            ZERO-LIMIT RTGS
                          </span>
                        </div>
                        <span className="font-['Times_New_Roman',serif] font-bold text-lg text-[#2C241E] block tracking-wider">
                          {virtualAccount.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(virtualAccount.accountNumber, "accountNumber")}
                          className="mt-2 text-[11px] font-semibold text-[#5C4529] hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === "accountNumber" ? (
                            <>
                              <CheckCheck size={12} className="text-[#5C4529]" />
                              <span>COPIED TO CLIPBOARD</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>COPY ACCOUNT NUMBER</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* IFSC Code */}
                      <div className="bg-[#FAF6F0] border border-[#DFCFC0] p-4 rounded-none relative">
                        <span className="text-[10px] uppercase tracking-widest text-[#8C7A6B] font-semibold block mb-1">
                          IFSC Code (RTGS / NEFT)
                        </span>
                        <span className="font-mono font-bold text-base text-[#2C241E] block">
                          {virtualAccount.ifsc}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(virtualAccount.ifsc, "ifsc")}
                          className="mt-2 text-[11px] font-semibold text-[#5C4529] hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === "ifsc" ? (
                            <>
                              <CheckCheck size={12} className="text-[#5C4529]" />
                              <span>COPIED TO CLIPBOARD</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>COPY IFSC CODE</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Exact Payable Amount */}
                      <div className="bg-[#FAF6F0] border border-[#5C4529] p-4 rounded-none relative">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] uppercase tracking-widest text-[#8C7A6B] font-semibold block">
                            Exact Transfer Amount
                          </span>
                          <span className="text-[9px] bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/40 px-1.5 py-0.5 rounded-none font-semibold">
                            MATCH EXACT
                          </span>
                        </div>
                        <span className="font-['Times_New_Roman',serif] font-bold text-2xl text-[#2C241E] block">
                          {formatINR(virtualAccount.amountExpected || (selectedPaymentMethod === "concierge_deposit" ? 50000 : totalAmount))}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(
                              String(virtualAccount.amountExpected || (selectedPaymentMethod === "concierge_deposit" ? 50000 : totalAmount)),
                              "amount"
                            )
                          }
                          className="mt-2 text-[11px] font-semibold text-[#5C4529] hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === "amount" ? (
                            <>
                              <CheckCheck size={12} className="text-[#5C4529]" />
                              <span>COPIED TO CLIPBOARD</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>COPY EXACT AMOUNT</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Operational Notes */}
                    <div className="bg-[#FAF6F0] border border-[#DFCFC0] p-4 text-xs text-[#6C5E52] leading-relaxed mb-6 space-y-2 rounded-none">
                      <p className="font-medium text-[#2C241E]">
                        • <strong className="text-[#5C4529]">24x7 Settlement:</strong> RTGS operates 24x7 with zero upper limit. Funds reflect in the Horologe Royale Escrow Account within minutes.
                      </p>
                      <p>
                        • <strong className="text-[#5C4529]">Direct Bank Wire:</strong> Initiate an RTGS or NEFT transfer from your bank&apos;s netbanking or mobile banking app to the dedicated virtual account details above.
                      </p>
                      <p>
                        • <strong className="text-[#5C4529]">Automated UTR Capture:</strong> As soon as your bank completes the inter-bank wire, the RBI settlement webhook validates the credit, marks your order confirmed, and issues your Official Tax Invoice.
                      </p>
                    </div>

                    {/* Polling & Settlement Status */}
                    <div className="border border-[#5C4529]/40 bg-[#FAF6F0] p-4 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-none">
                      <div className="flex items-center gap-3">
                        {orderPaid ? (
                          <div className="w-8 h-8 bg-[#5C4529] text-[#FAF6F0] flex items-center justify-center shrink-0">
                            <CheckCircle2 size={18} />
                          </div>
                        ) : (
                          <div className="w-8 h-8 bg-[#EFE8DD] text-[#5C4529] flex items-center justify-center shrink-0 border border-[#5C4529]/30">
                            <Loader2 size={18} className="animate-spin text-[#5C4529]" />
                          </div>
                        )}
                        <div>
                          <span className="font-semibold text-xs text-[#2C241E] uppercase tracking-wide block">
                            {orderPaid ? "FUNDS RECEIVED & RECONCILED" : "Awaiting RBI Inter-Bank Settlement..."}
                          </span>
                          <p className="text-[11px] text-[#7A6C5E] mt-0.5">
                            {orderPaid
                              ? "Your timepiece reservation is officially locked and secured."
                              : "Live status polling active every 5 seconds. No manual refresh needed."}
                          </p>
                        </div>
                      </div>

                      {!orderPaid ? (
                        <button
                          type="button"
                          disabled={isCheckingStatus}
                          onClick={checkManualSettlement}
                          className="shrink-0 border border-[#5C4529] bg-[#EFE8DD] hover:bg-[#E5DCCF] text-[#2C241E] text-xs px-4 py-2 uppercase tracking-wider font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <RefreshCw size={12} className={isCheckingStatus ? "animate-spin" : ""} />
                          <span>{isCheckingStatus ? "Checking..." : "Check Settlement Status"}</span>
                        </button>
                      ) : (
                        <a
                          href={`/invoice/${activeOrderNumber}?download=true`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] text-xs px-4 py-2 uppercase tracking-wider font-semibold flex items-center gap-2"
                        >
                          <FileText size={12} />
                          <span>View Tax Invoice</span>
                        </a>
                      )}
                    </div>
                  </section>

                  {/* ACQUISITION DOSSIER SUMMARY */}
                  <div className="bg-[#FAF6F0] border border-[#DFCFC0] p-6 text-xs text-[#6C5E52] space-y-3 rounded-none mb-6">
                    <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-2">
                      <span className="font-serif font-bold text-sm text-[#2C241E] uppercase tracking-wider">
                        Acquisition Dossier Information
                      </span>
                      <button
                        type="button"
                        onClick={() => setVirtualAccount(null)}
                        className="text-[11px] font-semibold text-[#5C4529] hover:underline uppercase tracking-wider cursor-pointer"
                      >
                        Edit Details / Reconfigure →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <span className="text-[10px] uppercase text-[#8C7A6B] block">Collector Legal Name</span>
                        <span className="font-medium text-[#2C241E] text-sm">{contactName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-[#8C7A6B] block">Email & Telephone</span>
                        <span className="font-medium text-[#2C241E] text-sm">{contactEmail} · {contactPhone}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-[#8C7A6B] block">Armored Delivery Destination</span>
                        <span className="font-medium text-[#2C241E] text-sm">{addressLine1}, {addressCity}, {addressState} {addressPostalCode}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-[#8C7A6B] block">Tax Compliance & PAN</span>
                        <span className="font-mono font-medium text-[#2C241E] text-sm">
                          {customerPan || "NOT RECORDED"} {customerGstin ? `(GSTIN: ${customerGstin})` : ""}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* STEP 1: COLLECTOR CONTACT & VERIFICATION */}
                  <section className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none p-6 sm:p-8 mb-6">
                    <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] mb-1.5 block">
                      STEP <span className="font-['Times_New_Roman',serif] text-xs">01</span>
                    </span>
                    <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-3 mb-6">
                      <h2 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wider">
                        Collector Contact & Verification
                  </h2>
                  {user ? (
                    <span className="text-[10px] bg-[#EFE8DD] text-[#5C4529] border border-[#DFCFC0] px-3 py-1 uppercase tracking-widest font-semibold rounded-none">
                      Authenticated Patron
                    </span>
                  ) : (
                    <span className="text-[10px] bg-[#FAF6F0] text-[#8C6D46] border border-[#DFCFC0] px-3 py-1 uppercase tracking-widest font-semibold rounded-none">
                      Private Vault Enrollment
                    </span>
                  )}
                </div>

                {user ? (
                  <div className="bg-[#EFE8DD]/70 border border-[#DFCFC0] p-4 text-xs space-y-1 mb-5 rounded-none">
                    <p className="font-semibold text-sm text-[#2C241E]">{user.name}</p>
                    <p className="text-[#6C5E52]">{user.email}</p>
                    <p className="text-[#6C5E52]">
                      Contact Tel:{" "}
                      <span className="font-['Times_New_Roman',serif]">
                        {user.phone || "Not recorded (add below)"}
                      </span>
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#EFE8DD]/70 border border-[#DFCFC0] p-4 text-xs mb-5 rounded-none space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-[#DFCFC0] pb-2">
                      <span className="font-serif font-bold text-sm text-[#2C241E] uppercase tracking-wider">
                        Private Vault Account Enrollment
                      </span>
                      <Link
                        href={`/signin?redirect=${encodeURIComponent(
                          typeof window !== "undefined"
                            ? window.location.pathname + window.location.search
                            : "/checkout"
                        )}`}
                        className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#5C4529] hover:underline"
                      >
                        Already a Collector? Sign In →
                      </Link>
                    </div>
                    <p className="text-[#6C5E52] leading-relaxed">
                      New collectors are automatically enrolled in a Private Vault Account using this email & phone so you can access your orders and Tax Invoices anytime.
                    </p>
                  </div>
                )}

              {/* Input Fields strictly matching contact page */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                    FULL LEGAL NAME *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Lord Charles Sterling"
                    className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                    EMAIL ADDRESS (INSURED UPDATES) *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="sterling@royale.com"
                    className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                    CONTACT TELEPHONE (ARMORED LOGISTICS ESCORT) *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    pattern="[0-9+\s\-]*"
                    required
                    value={contactPhone}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^0-9+\s-]/g, "");
                      setContactPhone(clean);
                    }}
                    onKeyDown={handlePhoneKeyDown}
                    placeholder="+91 98765 43210"
                    className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all font-['Times_New_Roman',serif]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                    GSTIN NUMBER (OPTIONAL — FOR BUSINESS TAX INVOICE)
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={customerGstin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "");
                      setCustomerGstin(val);
                      if (val.length === 15 && !customerPan) {
                        const extractedPan = val.substring(2, 12);
                        if (/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(extractedPan)) {
                          setCustomerPan(extractedPan);
                        }
                      }
                    }}
                    placeholder="E.G. 27ABCDE1234F1Z5"
                    className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-xs outline-none transition-all uppercase tracking-wider font-mono"
                  />
                  <p className="text-[11px] text-[#8C7A6B] mt-1.5 font-light">
                    For corporate acquisitions. Embeds your business PAN.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63]">
                      {totalAmount >= 200000 || customerGstin.trim().length === 0 ? (
                        <>
                          PAN NUMBER <span className="text-[#5C4529] font-bold">*</span>
                        </>
                      ) : (
                        "PAN NUMBER (OPTIONAL WITH GSTIN)"
                      )}
                    </label>
                    {/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(customerPan.trim()) && (
                      <span className="text-[10px] bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/40 px-2 py-0.5 rounded-none font-semibold uppercase tracking-wider">
                        Rule 114B Validated
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required={totalAmount >= 200000 || customerGstin.trim().length === 0}
                    maxLength={10}
                    value={customerPan}
                    onChange={(e) => setCustomerPan(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 10))}
                    placeholder="E.G. ABCDE1234F"
                    className={`w-full bg-[#EFE8DD]/70 border ${
                      /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(customerPan.trim())
                        ? "border-[#5C4529]"
                        : (totalAmount >= 200000 || customerGstin.trim().length === 0) && !customerPan
                        ? "border-[#5C4529]/60"
                        : "border-[#DFCFC0]"
                    } text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-xs outline-none transition-all uppercase tracking-wider font-mono`}
                  />
                  <p className="text-[11px] mt-1.5 font-light">
                    {totalAmount >= 200000 ? (
                      <span className="text-[#5C4529] font-medium">
                        Mandatory for acquisitions of ₹2,00,000+ under Income Tax Rule 114B.
                      </span>
                    ) : customerGstin.trim().length === 0 ? (
                      <span className="text-[#5C4529] font-medium">
                        Mandatory for individual / non-GSTIN acquisitions under Indian luxury compliance.
                      </span>
                    ) : (
                      <span className="text-[#8C7A6B]">
                        Optional — Embedded in your 15-character GSTIN.
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </section>

            {/* STEP 2: ARMORED VAULT DELIVERY ADDRESS */}
            <section className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none p-6 sm:p-8 mb-6">
              <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] mb-1.5 block">
                STEP <span className="font-['Times_New_Roman',serif] text-xs">02</span>
              </span>
              <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-3 mb-6">
                <h2 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wider">
                  Armored Vault Delivery Address
                </h2>
                {savedAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsAddingNewAddress(!isAddingNewAddress)}
                    className="text-xs uppercase tracking-wider font-semibold text-[#5C4529] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>{isAddingNewAddress ? "Use Saved Vault" : "Add New Delivery Destination"}</span>
                  </button>
                )}
              </div>

              {/* Saved Address Radio Cards */}
              {!isAddingNewAddress && savedAddresses.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  {savedAddresses.map((addr, idx) => {
                    const isSelected = selectedAddressIndex === idx;
                    return (
                      <div
                        key={addr._id || idx}
                        onClick={() => setSelectedAddressIndex(idx)}
                        className={`border rounded-none p-4 cursor-pointer transition-all relative ${
                          isSelected
                            ? "border-[#5C4529] bg-[#EFE8DD]/70"
                            : "border-[#DFCFC0] bg-[#FAF6F0] hover:border-[#A89887]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-xs text-[#2C241E] uppercase tracking-wider">
                            {addr.tag || "Vault Destination"}
                          </span>
                          {isSelected && (
                            <span className="w-4 h-4 bg-[#5C4529] text-white flex items-center justify-center rounded-none text-[10px]">
                              <Check size={11} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#2C241E] font-medium">{addr.name}</p>
                        <p className="text-xs text-[#6C5E52] leading-relaxed mt-1">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}
                        </p>
                        <p className="text-xs text-[#6C5E52]">
                          {addr.city}, {addr.state}{" "}
                          <span className="font-['Times_New_Roman',serif]">{addr.postalCode}</span>
                        </p>
                        <p className="text-xs text-[#6C5E52] mt-0.5">
                          Tel:{" "}
                          <span className="font-['Times_New_Roman',serif]">{addr.phone}</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* New Address Form */}
              {(isAddingNewAddress || savedAddresses.length === 0) && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                      STREET ADDRESS (PRIVATE ENCLAVE / VAULT) *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="e.g. 14A Altamount Road, Cumballa Hill"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                      APARTMENT, SUITE, OR RESIDENCY WING (OPTIONAL)
                    </label>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Penthouse 4, East Wing"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                        CITY *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressCity}
                        onChange={(e) => setAddressCity(e.target.value)}
                        placeholder="Mumbai"
                        className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                        STATE / EMIRATE *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressState}
                        onChange={(e) => setAddressState(e.target.value)}
                        placeholder="Maharashtra"
                        className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                        PIN / POSTAL CODE *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressPostalCode}
                        onChange={(e) => setAddressPostalCode(e.target.value)}
                        placeholder="400001"
                        className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all font-['Times_New_Roman',serif]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                      COUNTRY / TERRITORY *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressCountry}
                      onChange={(e) => setAddressCountry(e.target.value)}
                      placeholder="India"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3.5 focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529] text-sm outline-none transition-all"
                    />
                  </div>
                </div>
              )}

              {/* BILLING ADDRESS TOGGLE & FIELDS (INVOICE TO) */}
              <div className="mt-6 pt-5 border-t border-[#DFCFC0]">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={billingSameAsShipping}
                    onChange={(e) => setBillingSameAsShipping(e.target.checked)}
                    className="w-4 h-4 rounded-none accent-[#5C4529] cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-medium uppercase tracking-wider text-[#2C241E]">
                    Billing address is the same as shipping address
                  </span>
                </label>

                {!billingSameAsShipping && (
                  <div className="mt-5 p-4 sm:p-5 bg-[#EFE8DD]/40 border border-[#DFCFC0] space-y-4 animate-in fade-in duration-200">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#5C4529] block">
                      BILLING ENTITY &amp; REGISTERED TAX ADDRESS (INVOICE TO)
                    </span>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                        BILLING NAME / REGISTERED COMPANY NAME *
                      </label>
                      <input
                        type="text"
                        value={billingName}
                        onChange={(e) => setBillingName(e.target.value)}
                        placeholder="e.g. Lord Charles Sterling or Sterling Holdings Pvt Ltd"
                        className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                          BILLING ADDRESS LINE 1 *
                        </label>
                        <input
                          type="text"
                          value={billingLine1}
                          onChange={(e) => setBillingLine1(e.target.value)}
                          placeholder="Suite, Building, Street"
                          className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                          BILLING ADDRESS LINE 2 (OPTIONAL)
                        </label>
                        <input
                          type="text"
                          value={billingLine2}
                          onChange={(e) => setBillingLine2(e.target.value)}
                          placeholder="Landmark or Floor"
                          className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                          CITY / DISTRICT *
                        </label>
                        <input
                          type="text"
                          value={billingCity}
                          onChange={(e) => setBillingCity(e.target.value)}
                          placeholder="Mumbai"
                          className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                          STATE / PROVINCE *
                        </label>
                        <input
                          type="text"
                          value={billingState}
                          onChange={(e) => setBillingState(e.target.value)}
                          placeholder="Maharashtra"
                          className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                          PIN / POSTAL CODE *
                        </label>
                        <input
                          type="text"
                          value={billingPostalCode}
                          onChange={(e) => setBillingPostalCode(e.target.value)}
                          placeholder="400001"
                          className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529] font-['Times_New_Roman',serif]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.18em] uppercase text-[#7A6E63] mb-2">
                        COUNTRY *
                      </label>
                      <input
                        type="text"
                        value={billingCountry}
                        onChange={(e) => setBillingCountry(e.target.value)}
                        placeholder="India"
                        className="w-full bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-4 py-3 text-sm outline-none focus:border-[#5C4529]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* STEP 3: BESPOKE LOGISTICS & DELIVERY OPTIONS */}
            <section className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none p-6 sm:p-8 mb-6">
              <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] mb-1.5 block">
                STEP <span className="font-['Times_New_Roman',serif] text-xs">03</span>
              </span>
              <div className="border-b border-[#DFCFC0] pb-3 mb-6">
                <h2 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wider">
                  Bespoke Logistics & Delivery Options
                </h2>
              </div>

              <div className="space-y-3">
                {/* Sole Active Option: Insured Armored Courier */}
                <div className="border border-[#5C4529] bg-[#EFE8DD]/70 rounded-none p-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-8 h-8 rounded-none bg-[#5C4529] text-[#FAF6F0] flex items-center justify-center shrink-0 mt-0.5">
                      <Truck size={16} />
                    </div>
                    <div>
                      <span className="font-semibold text-xs sm:text-sm text-[#2C241E] uppercase tracking-wide block">
                        Insured Armored Courier
                      </span>
                      <p className="text-xs text-[#6C5E52] mt-1 leading-relaxed">
                        Dedicated door-to-door transit with armed courier security and full transit coverage.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[11px] font-semibold tracking-wider uppercase text-[#5C4529] bg-[#EFE8DD] border border-[#DFCFC0] px-3 py-1 rounded-none">
                      COMPLIMENTARY
                    </span>
                    <span className="w-4 h-4 bg-[#5C4529] text-white flex items-center justify-center rounded-none text-[10px]">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* STEP 4: SECURE PAYMENT GATEWAY */}
            <section className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none p-6 sm:p-8 mb-6">
              <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] mb-1.5 block">
                STEP <span className="font-['Times_New_Roman',serif] text-xs">04</span>
              </span>
              <div className="border-b border-[#DFCFC0] pb-3 mb-6">
                <h2 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wider">
                  Secure Settlement Gateway
                </h2>
                <p className="text-xs text-[#7A6C5E] mt-1 font-light">
                  Compliant high-ticket settlement via dedicated RBI-monitored escrow virtual accounts.
                </p>
              </div>

              <div className="space-y-4 mb-6">
                {/* Option 1: Instant Bank Transfer (RTGS / NEFT) - PRIMARY */}
                <div
                  onClick={() => setSelectedPaymentMethod("rtgs_neft")}
                  className={`border rounded-none p-5 cursor-pointer transition-all relative ${
                    selectedPaymentMethod === "rtgs_neft"
                      ? "border-[#5C4529] bg-[#EFE8DD]/80 shadow-xs"
                      : "border-[#DFCFC0] bg-[#FAF6F0] hover:border-[#A89887]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-none bg-[#5C4529] text-[#FAF6F0] flex items-center justify-center shrink-0 mt-0.5">
                        <Building2 size={18} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-semibold text-sm text-[#2C241E] uppercase tracking-wide">
                            Instant Bank Transfer (RTGS / NEFT)
                          </span>
                          <span className="text-[10px] bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/40 px-2 py-0.5 rounded-none font-semibold uppercase tracking-wider">
                            Primary & Recommended
                          </span>
                        </div>
                        <p className="text-xs text-[#6C5E52] mt-1.5 leading-relaxed">
                          Direct settlement into a dedicated RBI-monitored escrow virtual account. Zero transaction fee caps. Instant 24x7 clearance across all Indian banks for transactions of ₹2,00,000 and above.
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 mt-1">
                      <span
                        className={`w-5 h-5 flex items-center justify-center rounded-none text-[11px] transition-colors ${
                          selectedPaymentMethod === "rtgs_neft"
                            ? "bg-[#5C4529] text-white"
                            : "border border-[#DFCFC0] bg-transparent"
                        }`}
                      >
                        {selectedPaymentMethod === "rtgs_neft" && <Check size={12} strokeWidth={3} />}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Option 2: Reserve via Concierge Deposit (₹50,000) */}
                <div
                  onClick={() => setSelectedPaymentMethod("concierge_deposit")}
                  className={`border rounded-none p-5 cursor-pointer transition-all relative ${
                    selectedPaymentMethod === "concierge_deposit"
                      ? "border-[#5C4529] bg-[#EFE8DD]/80 shadow-xs"
                      : "border-[#DFCFC0] bg-[#FAF6F0] hover:border-[#A89887]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-none bg-[#FAF6F0] border border-[#5C4529] text-[#5C4529] flex items-center justify-center shrink-0 mt-0.5">
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-semibold text-sm text-[#2C241E] uppercase tracking-wide">
                            Reserve via Concierge Deposit (₹50,000)
                          </span>
                          <span className="text-[10px] bg-[#FAF6F0] text-[#7A6C5E] border border-[#DFCFC0] px-2 py-0.5 rounded-none font-semibold uppercase tracking-wider">
                            48-Hour Vault Hold
                          </span>
                        </div>
                        <p className="text-xs text-[#6C5E52] mt-1.5 leading-relaxed">
                          Place an immediate ₹50,000 holding deposit via bank wire to remove this timepiece from public boutique sale. The remaining balance ({formatINR(Math.max(0, totalAmount - 50000))}) is settled prior to armored logistics dispatch.
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 mt-1">
                      <span
                        className={`w-5 h-5 flex items-center justify-center rounded-none text-[11px] transition-colors ${
                          selectedPaymentMethod === "concierge_deposit"
                            ? "bg-[#5C4529] text-white"
                            : "border border-[#DFCFC0] bg-transparent"
                        }`}
                      >
                        {selectedPaymentMethod === "concierge_deposit" && <Check size={12} strokeWidth={3} />}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#DFCFC0]">
                <div className="flex items-center gap-2 text-xs text-[#6C5E52]">
                  <ShieldCheck size={15} className="text-[#5C4529] shrink-0" />
                  <span>
                    <span className="font-['Times_New_Roman',serif]">256</span>-Bit Encrypted Vault
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#6C5E52]">
                  <CheckCircle2 size={15} className="text-[#5C4529] shrink-0" />
                  <span>Authenticity Guaranteed</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#6C5E52]">
                  <Package size={15} className="text-[#5C4529] shrink-0" />
                  <span>Transit Insurance Included</span>
                </div>
              </div>
            </section>
          </>
        )}
      </div>

          {/* ============================================================= */}
          {/* RIGHT COLUMN: STICKY ORDER DOSSIER & LEDGER (lg:col-span-4)   */}
          {/* ============================================================= */}
          <aside className="lg:col-span-4 sticky top-28 space-y-6">
            <div className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none p-6 sm:p-8">
              <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] mb-1.5 block">
                ACQUISITION DOSSIER
              </span>
              <h3 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wider mb-6">
                Order Summary
              </h3>

              {/* Timepiece Item Card */}
              {isLoadingTimepiece ? (
                <div className="py-12 text-center">
                  <Loader2 size={24} className="animate-spin text-[#5C4529] mx-auto mb-2" />
                  <span className="text-xs uppercase tracking-widest text-[#7A6C5E]">
                    Loading Timepiece Dossier...
                  </span>
                </div>
              ) : timepiece ? (
                <div className="pb-5 border-b border-[#DFCFC0] mb-5">
                  <div className="flex gap-4 items-start">
                    <div className="w-20 h-20 bg-[#F5EFE6] border border-[#DFCFC0] rounded-none shrink-0 overflow-hidden relative">
                      <img
                        src={normalizeProductImageUrl(timepiece.image)}
                        alt={timepiece.name}
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-contain p-1"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallbackApplied) {
                            target.dataset.fallbackApplied = "true";
                            target.src = "/logo.png";
                          }
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] uppercase tracking-widest text-[#8C7A6B] font-semibold block truncate">
                        {timepiece.brand}
                      </span>
                      <h4 className="font-serif text-base text-[#2C241E] font-medium leading-snug mt-0.5">
                        {timepiece.name}
                      </h4>
                      <p className="text-[11px] text-[#7A6C5E] font-mono mt-0.5 truncate">
                        Ref: <span className="font-['Times_New_Roman',serif]">{timepiece.reference}</span>
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[10px] bg-[#EFE8DD] text-[#5C4529] border border-[#DFCFC0] px-2 py-0.5 rounded-none font-medium uppercase tracking-wider">
                          {timepiece.conditionBadge || "Certified"}
                        </span>
                        <span className="font-['Times_New_Roman',serif] tracking-tight text-base font-semibold text-[#2C241E]">
                          {formatINR(timepiece.price)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-[#7A6C5E]">
                  No timepiece selected.{" "}
                  <Link href="/collections" className="underline text-[#5C4529]">
                    Explore Collections
                  </Link>
                </div>
              )}

              {/* Financial Ledger */}
              <div className="space-y-3.5 text-xs mb-6">
                <div className="flex justify-between text-[#6C5E52]">
                  <span>Timepiece Subtotal</span>
                  <span className="font-['Times_New_Roman',serif] text-sm text-[#2C241E] font-medium">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6C5E52]">
                  <span>Insured Priority Armored Transit</span>
                  <span className="font-semibold text-[#5C4529] uppercase tracking-wider">
                    COMPLIMENTARY
                  </span>
                </div>
                <div className="flex justify-between text-[#6C5E52]">
                  <span>GST (<span className="font-['Times_New_Roman',serif]">3%</span> Luxury Horology Rate)</span>
                  <span className="font-['Times_New_Roman',serif] text-sm text-[#2C241E] font-medium">
                    {formatINR(tax)}
                  </span>
                </div>
                <div className="border-t border-[#DFCFC0] pt-3.5 flex justify-between items-baseline">
                  <div>
                    <span className="font-serif text-base text-[#2C241E] font-semibold block">
                      Total Investment
                    </span>
                    <span className="text-[10px] text-[#8C7A6B] block">
                      All taxes & transit insurance included
                    </span>
                  </div>
                  <span className="font-['Times_New_Roman',serif] font-medium text-2xl text-[#2C241E]">
                    {formatINR(totalAmount)}
                  </span>
                </div>

                {selectedPaymentMethod === "concierge_deposit" && (
                  <div className="border-t border-dashed border-[#DFCFC0] pt-3 space-y-2">
                    <div className="flex justify-between text-[#5C4529] font-medium">
                      <span>Holding Deposit (Due Now)</span>
                      <span className="font-['Times_New_Roman',serif] text-base font-bold">
                        {formatINR(50000)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#7A6C5E]">
                      <span>Balance Due Before Armored Dispatch</span>
                      <span className="font-['Times_New_Roman',serif]">
                        {formatINR(Math.max(0, totalAmount - 50000))}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {!virtualAccount ? (
                <button
                  type="button"
                  disabled={isSubmitting || !timepiece}
                  onClick={handleProceedToPayment}
                  className="w-full bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none py-4 px-6 text-xs tracking-[0.2em] uppercase font-semibold transition-all cursor-pointer shadow-none active:scale-[0.99] mt-6 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin text-[#FAF6F0]" />
                      <span>Generating Escrow Virtual Account...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {selectedPaymentMethod === "concierge_deposit"
                          ? "PAY ₹50,000 DEPOSIT & HOLD"
                          : "PROCEED TO INSTANT BANK WIRE"}
                      </span>
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              ) : !orderPaid ? (
                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("wire-transfer-card");
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="w-full bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none py-4 px-6 text-xs tracking-[0.2em] uppercase font-semibold transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Building2 size={15} />
                    <span>VIEW WIRE TRANSFER DESK</span>
                  </button>
                  <p className="text-[11px] text-[#7A6C5E] text-center font-light">
                    Awaiting RTGS / NEFT inter-bank settlement.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-3">
                  <a
                    href={`/invoice/${activeOrderNumber}?download=true`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none py-4 px-6 text-xs tracking-[0.2em] uppercase font-semibold transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <FileText size={15} />
                    <span>DOWNLOAD TAX INVOICE</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => router.replace("/account?tab=orders")}
                    className="w-full border border-[#5C4529] bg-[#EFE8DD] hover:bg-[#E5DCCF] text-[#2C241E] rounded-none py-3.5 px-6 text-xs tracking-[0.18em] uppercase font-semibold transition-all cursor-pointer text-center"
                  >
                    VIEW VAULT LEDGER →
                  </button>
                </div>
              )}
            </div>

            {/* Trust Pillars Card */}
            <div className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none p-6 text-xs space-y-4">
              <div className="flex items-start gap-3.5">
                <ShieldCheck size={18} className="text-[#5C4529] shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-semibold text-[#2C241E] uppercase tracking-wider text-[11px]">
                    Verified Swiss Provenance
                  </h5>
                  <p className="text-[#7A6C5E] mt-1 leading-relaxed text-[11px]">
                    Every timepiece passes a <span className="font-['Times_New_Roman',serif]">48</span>-point mechanical inspection and certificate authenticity check.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Truck size={18} className="text-[#5C4529] shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-semibold text-[#2C241E] uppercase tracking-wider text-[11px]">
                    <span className="font-['Times_New_Roman',serif]">100%</span> Insured Armored Transit
                  </h5>
                  <p className="text-[#7A6C5E] mt-1 leading-relaxed text-[11px]">
                    Full value insured transit underwritten by Lloyd&apos;s of London until physical handover.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Headphones size={18} className="text-[#5C4529] shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-semibold text-[#2C241E] uppercase tracking-wider text-[11px]">
                    Concierge White-Glove Support
                  </h5>
                  <p className="text-[#7A6C5E] mt-1 leading-relaxed text-[11px]">
                    Private horologist on call <span className="font-['Times_New_Roman',serif]">24/7</span> for delivery coordination and provenance dossier questions.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
        )}

        {/* ============================================================= */}
        {/* ORDER CONFIRMATION MODAL                                      */}
        {/* ============================================================= */}
        {confirmedOrder && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                router.replace("/account?tab=orders");
              }
            }}
            className="fixed inset-0 z-50 bg-[#2C241E]/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          >
            <div className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none max-w-xl w-full p-6 sm:p-8 shadow-2xl relative">
              {/* Close Button Redirecting to Account Vault Ledger */}
              <button
                type="button"
                onClick={() => router.replace("/account?tab=orders")}
                aria-label="Close modal and view vault orders"
                className="absolute top-4 right-4 text-[#8C7A6B] hover:text-[#2C241E] p-1.5 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="text-center">
                <div className="w-14 h-14 rounded-none bg-[#5C4529] text-[#FAF6F0] flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={32} />
                </div>
                <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] block mb-1.5">
                  PRIVATE VAULT ALLOCATION
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#2C241E] mb-2 uppercase tracking-wider">
                  Acquisition Reserved
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6C5E] font-light max-w-md mx-auto leading-relaxed mb-6 font-sans">
                  Your certified timepiece reservation has been recorded in the Horologe Royale Ledger.
                </p>

                {/* Order Summary Box */}
                <div className="bg-[#EFE8DD]/70 border border-[#DFCFC0] p-4 text-left text-xs mb-6 space-y-2.5 rounded-none font-sans">
                  <div className="flex justify-between border-b border-[#DFCFC0] pb-2">
                    <span className="text-[#8C7A6B] uppercase tracking-wider text-[11px]">Order Reference</span>
                    <span className="font-['Times_New_Roman',serif] font-semibold text-[#2C241E]">
                      {confirmedOrder.orderNumber}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#DFCFC0] pb-2">
                    <span className="text-[#8C7A6B] uppercase tracking-wider text-[11px]">Client</span>
                    <span className="font-medium text-[#2C241E]">
                      {confirmedOrder.customerSnapshot?.name}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#DFCFC0] pb-2">
                    <span className="text-[#8C7A6B] uppercase tracking-wider text-[11px]">Total Investment</span>
                    <span className="font-['Times_New_Roman',serif] font-medium text-base text-[#2C241E]">
                      {formatINR(confirmedOrder.financials?.totalAmount || totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-[#8C7A6B] uppercase tracking-wider text-[11px]">Delivery Mode</span>
                    <span className="font-medium text-[#5C4529]">
                      Insured Armored Courier
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3">
                  <a
                    href={`/invoice/${confirmedOrder.orderNumber}?download=true`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] py-4 text-xs font-semibold uppercase tracking-[0.2em] text-center transition-colors rounded-none flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <FileText size={16} />
                    <span>DOWNLOAD TAX INVOICE ↓</span>
                  </a>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => router.replace("/account?tab=orders")}
                      className="flex-1 border border-[#5C4529] bg-[#EFE8DD] hover:bg-[#E5DCCF] text-[#2C241E] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-center transition-colors rounded-none cursor-pointer"
                    >
                      VIEW MY ORDERS & VAULT LEDGER →
                    </button>
                    <button
                      type="button"
                      onClick={() => router.replace("/collections")}
                      className="flex-1 border border-[#DFCFC0] hover:bg-[#EFE8DD]/50 text-[#2C241E] py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-center transition-colors rounded-none cursor-pointer"
                    >
                      EXPLORE MORE TIMEPIECES →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer hideTopStrip />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EDE5DA] flex items-center justify-center">
          <Loader2 size={32} className="animate-spin text-[#5C4529]" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
