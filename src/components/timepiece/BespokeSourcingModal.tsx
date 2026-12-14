"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  X,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Sparkles,
  MessageSquare,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/siteSettingsHelpers";
import { normalizeProductImageUrl } from "@/lib/imageUrl";
import type { TimepieceEnquiryData } from "./TimepieceEnquiryModal";

interface BespokeSourcingModalProps {
  isOpen: boolean;
  onClose: () => void;
  timepiece?: TimepieceEnquiryData;
  initialQuery?: string;
}

const CONDITION_OPTIONS = [
  "Unworn / Mint",
  "Pre-Owned Full Set",
  "Vintage",
] as const;

const SCOPE_OPTIONS = [
  "Full Set — Box & Papers",
  "Watch Only",
  "Either",
] as const;

const CASE_MATERIALS = [
  "Stainless Steel",
  "18k Rose Gold",
  "18k Yellow Gold",
  "18k White Gold",
  "Platinum",
  "Titanium",
  "Two-Tone",
  "Ceramic / Carbon",
  "Open to Preference",
] as const;

interface LuxuryDropdownProps {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (nextVal: string) => void;
}

function LuxuryDropdown({
  label,
  value,
  options,
  onChange,
}: LuxuryDropdownProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    Math.max(0, options.indexOf(value))
  );
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHighlightedIndex(Math.max(0, options.indexOf(value)));
  }, [value, options]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) =>
          prev === 0 ? options.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) {
        const chosen = options[highlightedIndex];
        if (chosen) onChange(chosen);
        setOpen(false);
      } else {
        setOpen(true);
      }
    } else if (e.key === "Tab" && open) {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <span className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
        {label}
      </span>

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`w-full bg-[#EFE8DD]/70 border text-left text-[#2C241E] rounded-none px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer outline-none ${
          open
            ? "border-[#5C4529] bg-[#FAF6F0]"
            : "border-[#DFCFC0] hover:border-[#8C7A6B] focus:border-[#5C4529]"
        }`}
      >
        <span className="truncate font-normal">{value}</span>
        <ChevronDown
          size={14}
          className={`text-[#5C4529] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : "rotate-0"
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#FAF6F0] border border-[#DFCFC0] shadow-xl rounded-none py-1 max-h-52 overflow-y-auto animate-in fade-in duration-150"
        >
          {options.map((opt, idx) => {
            const isSelected = opt === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li
                key={opt}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`px-3 py-2 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-[#EFE8DD] text-[#5C4529] font-semibold"
                    : isHighlighted
                      ? "bg-[#EFE8DD]/70 text-[#2C241E]"
                      : "text-[#2C241E] hover:bg-[#EFE8DD]/60"
                }`}
              >
                <span className="truncate">{opt}</span>
                {isSelected && (
                  <Check size={13} className="text-[#5C4529] shrink-0" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function BespokeSourcingModal({
  isOpen,
  onClose,
  timepiece,
  initialQuery,
}: BespokeSourcingModalProps) {
  // Collector Details
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Timepiece Specifications
  const [brandModel, setBrandModel] = useState("");
  const [reference, setReference] = useState("");
  const [dialColor, setDialColor] = useState("");
  const [caseMaterial, setCaseMaterial] = useState("Stainless Steel");
  const [caseSize, setCaseSize] = useState("");
  const [strapPreference, setStrapPreference] = useState("");
  const [condition, setCondition] = useState<string>(CONDITION_OPTIONS[0]);
  const [scope, setScope] = useState<string>(SCOPE_OPTIONS[0]);
  const [targetBudget, setTargetBudget] = useState("");
  const [notes, setNotes] = useState("");

  // Live Concierge WhatsApp URL (prioritizes bespokeSourcingWhatsapp)
  const [whatsappBaseUrl, setWhatsappBaseUrl] = useState(
    "https://wa.me/919967589330"
  );

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [dossierRef, setDossierRef] = useState("");
  const [whatsappDeepLink, setWhatsappDeepLink] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    setIsSuccess(false);
    setFormError(null);
    const trimmedQuery = initialQuery?.trim() || "";
    setBrandModel(trimmedQuery || timepiece?.title || "");
    setReference(timepiece?.reference || "");

    async function hydrateModalContext() {
      try {
        const [meRes, settingsRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }).catch(() => null),
          fetch(`/api/settings?t=${Date.now()}`, { cache: "no-store" }).catch(
            () => null
          ),
        ]);

        if (meRes && meRes.ok) {
          const meData = await meRes.json();
          if (meData?.authenticated && meData?.user) {
            const u = meData.user;
            const resolvedName = u.name || u.fullName;
            const resolvedPhone = u.phone || u.mobile;
            if (resolvedName) setName((prev) => prev || resolvedName);
            if (u.email) setEmail((prev) => prev || u.email);
            if (resolvedPhone) setPhone((prev) => prev || resolvedPhone);
          }
        }

        if (settingsRes && settingsRes.ok) {
          const sData = await settingsRes.json();
          if (sData?.success && sData?.settings) {
            const s = sData.settings;
            const preferredWhatsapp =
              typeof s.bespokeSourcingWhatsapp === "string" &&
              s.bespokeSourcingWhatsapp.trim()
                ? s.bespokeSourcingWhatsapp
                : s.footerWhatsapp;
            setWhatsappBaseUrl(buildWhatsAppUrl(preferredWhatsapp, s.whatsappUrl));
          }
        }
      } catch {
        // Fallback defaults remain active
      }
    }

    hydrateModalContext();
  }, [isOpen, initialQuery, timepiece?.title, timepiece?.reference]);

  if (!isOpen) return null;

  const handlePhoneKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key)
    ) {
      return;
    }
    if (!/[0-9+\s-]/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError("Please enter your full name.");
      return;
    }
    if (!phone.trim() || phone.trim().replace(/\D/g, "").length < 8) {
      setFormError("Please enter a valid WhatsApp / telephone number.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!brandModel.trim()) {
      setFormError("Please specify the desired brand & model.");
      return;
    }

    const specsPayload = {
      brandModel: brandModel.trim(),
      reference: reference.trim(),
      dialColor: dialColor.trim(),
      caseMaterial: caseMaterial.trim(),
      caseSize: caseSize.trim(),
      strapPreference: strapPreference.trim(),
      condition,
      scope,
      targetBudget: targetBudget.trim(),
      notes: notes.trim(),
    };

    const summaryLines = [
      `Brand & Model: ${specsPayload.brandModel}`,
      specsPayload.reference ? `Reference: ${specsPayload.reference}` : null,
      specsPayload.dialColor ? `Dial: ${specsPayload.dialColor}` : null,
      specsPayload.caseMaterial
        ? `Material: ${specsPayload.caseMaterial}`
        : null,
      specsPayload.caseSize ? `Case Size: ${specsPayload.caseSize}` : null,
      specsPayload.strapPreference
        ? `Bracelet / Strap: ${specsPayload.strapPreference}`
        : null,
      `Condition: ${specsPayload.condition}`,
      `Scope: ${specsPayload.scope}`,
      specsPayload.targetBudget
        ? `Target Budget: ${specsPayload.targetBudget}`
        : null,
      specsPayload.notes ? `Collector Notes: ${specsPayload.notes}` : null,
    ].filter(Boolean);

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "bespoke_sourcing",
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          subject: `Bespoke Sourcing Dossier: ${specsPayload.brandModel}${
            specsPayload.reference ? ` (Ref. ${specsPayload.reference})` : ""
          }`,
          message: summaryLines.join(" | "),
          timepiece: timepiece?.title
            ? {
                timepieceId: timepiece.timepieceId,
                slug: timepiece.slug,
                title: timepiece.title,
                brand: timepiece.brand,
                reference: timepiece.reference,
                price: timepiece.price,
                image: timepiece.image,
              }
            : undefined,
          sourcingSpecs: specsPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error || "Failed to transmit bespoke sourcing dossier."
        );
      }

      const year = new Date().getFullYear();
      const generatedRef: string =
        data.dossierRef || data.inquiry?.dossierRef || `HR-SRC-${year}-0001`;

      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const timepieceUrl = timepiece?.slug
        ? `${origin}/timepiece/${timepiece.slug}`
        : null;
      const dossierUrl = `${origin}/sourcing/${generatedRef}`;

      const briefing = [
        `HOROLOGE ROYALE — PRIVATE BESPOKE SOURCING DOSSIER`,
        `Dossier Ref: ${generatedRef}`,
        `Collector: ${name.trim()}`,
        ``,
        `Requested Specifications:`,
        `• Timepiece: ${specsPayload.brandModel}${
          specsPayload.reference ? ` (Ref. ${specsPayload.reference})` : ""
        }`,
        specsPayload.dialColor
          ? `• Dial Color: ${specsPayload.dialColor}`
          : null,
        specsPayload.caseMaterial
          ? `• Case Material: ${specsPayload.caseMaterial}`
          : null,
        specsPayload.caseSize ? `• Case Size: ${specsPayload.caseSize}` : null,
        specsPayload.strapPreference
          ? `• Bracelet / Strap: ${specsPayload.strapPreference}`
          : null,
        `• Condition: ${specsPayload.condition}`,
        `• Scope: ${specsPayload.scope}`,
        specsPayload.targetBudget
          ? `• Target Budget: ${specsPayload.targetBudget}`
          : null,
        specsPayload.notes ? `• Notes: ${specsPayload.notes}` : null,
        ``,
        timepieceUrl ? `Reference Piece: ${timepieceUrl}` : null,
        `Official Dossier: ${dossierUrl}`,
      ]
        .filter((line) => line !== null)
        .join("\n");

      const waUrl = `${whatsappBaseUrl}?text=${encodeURIComponent(briefing)}`;
      setDossierRef(generatedRef);
      setWhatsappDeepLink(waUrl);
      setIsSuccess(true);

      if (typeof window !== "undefined") {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Error submitting bespoke dossier";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="bg-[#FAF6F0] border border-[#DFCFC0] rounded-none max-w-2xl w-full p-5 sm:p-8 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto animate-in zoom-in-95">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 sm:right-5 sm:top-5 text-[#8C7A6B] hover:text-[#2C241E] p-1.5 transition-colors cursor-pointer"
          aria-label="Close Bespoke Sourcing Modal"
        >
          <X size={20} />
        </button>

        {isSuccess ? (
          <div className="text-center py-6 sm:py-8 space-y-5">
            <div className="w-12 h-12 bg-[#2C241E] text-[#FAF6F0] rounded-none flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 size={24} className="text-[#9D7E50]" />
            </div>

            <span className="text-[11px] font-semibold tracking-[0.25em] uppercase text-[#8C6D46] block">
              COMMISSION DOSSIER REGISTERED
            </span>

            <h3 className="font-serif text-2xl sm:text-3xl text-[#2C241E] font-medium uppercase tracking-wide">
              Bespoke Sourcing Initiated
            </h3>

            <p className="text-xs sm:text-sm text-[#5C4F42] max-w-md mx-auto leading-relaxed font-light">
              Your private sourcing commission has been logged in our Vault Concierge ledger and prepared for WhatsApp briefing.
            </p>

            <div className="bg-[#EFE8DD]/85 border border-[#DFCFC0] p-4 max-w-sm mx-auto rounded-none">
              <span className="block text-[10px] uppercase tracking-[0.2em] text-[#8C7A6B] font-sans mb-1">
                Dossier Reference Code
              </span>
              <span className="font-['Times_New_Roman',serif] font-semibold text-xl text-[#2C241E] tracking-wide">
                {dossierRef}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {whatsappDeepLink && (
                <a
                  href={whatsappDeepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-3.5 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none text-xs tracking-[0.18em] uppercase font-semibold transition-all inline-flex items-center justify-center gap-2 shadow-xs"
                >
                  <MessageSquare size={14} />
                  <span>Open WhatsApp Briefing</span>
                </a>
              )}
              {dossierRef && (
                <Link
                  href={`/sourcing/${dossierRef}`}
                  target="_blank"
                  className="w-full sm:w-auto px-6 py-3.5 border border-[#5C4529] text-[#2C241E] hover:bg-[#EFE8DD] rounded-none text-xs tracking-[0.18em] uppercase font-semibold transition-all inline-flex items-center justify-center gap-2"
                >
                  <span>View Dossier</span>
                  <ExternalLink size={13} />
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-xs uppercase tracking-[0.18em] text-[#7A6C5E] hover:text-[#2C241E] underline pt-2 cursor-pointer"
            >
              Return to Timepiece
            </button>
          </div>
        ) : (
          <div>
            {/* Modal Header */}
            <div className="mb-5 pr-8">
              <span className="text-[10px] uppercase tracking-[0.22em] font-semibold text-[#8C6D46] flex items-center gap-1.5 mb-1">
                <Sparkles size={12} />
                PRIVATE COMMISSION DESK
              </span>
              <h3 className="font-serif text-2xl text-[#2C241E] font-medium uppercase tracking-wide">
                Request Bespoke Sourcing
              </h3>
              <p className="text-xs text-[#7A6C5E] mt-1 font-light leading-relaxed">
                Specify your exact configuration requirements below. Our senior horologists will open an archival search through our global vault network.
              </p>
            </div>

            {/* Compact Reference Timepiece Strip (only when anchored to a catalog timepiece) */}
            {timepiece?.title && (
              <div className="flex items-center gap-3.5 p-3 bg-[#EFE8DD]/75 border border-[#DFCFC0] rounded-none mb-5">
                <div className="w-14 h-14 bg-white border border-[#DFCFC0] shrink-0 overflow-hidden">
                  <img
                    src={normalizeProductImageUrl(timepiece.image || "/assets/Rolex Daytona.png")}
                    alt={timepiece.title}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallbackApplied) {
                        target.dataset.fallbackApplied = "true";
                        target.src = "/logo.png";
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] uppercase tracking-widest text-[#7A6C5E] font-medium block truncate">
                    Reference Piece • {timepiece.brand || "Horologe Royale"}
                  </span>
                  <h4 className="font-serif text-sm text-[#2C241E] font-medium truncate">
                    {timepiece.title}
                  </h4>
                  {timepiece.reference && (
                    <span className="text-[11px] font-['Times_New_Roman',serif] text-[#5C4529]">
                      Ref. {timepiece.reference}
                    </span>
                  )}
                </div>
              </div>
            )}

            {formError && (
              <div className="mb-4 p-3 bg-[#EFE8DD] border border-[#5C4529] text-xs text-[#5C4529] font-medium flex items-center gap-2 rounded-none">
                <span>•</span>
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Section 1: Collector Details */}
              <div className="space-y-3">
                <div className="border-b border-[#DFCFC0] pb-1.5">
                  <span className="text-[10px] uppercase tracking-[0.22em] font-semibold text-[#5C4529]">
                    01. Collector Details
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Mehta"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      WhatsApp / Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onKeyDown={handlePhoneKeyDown}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/[^0-9+\s-]/g, ""))
                      }
                      placeholder="+91 98200 12345"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs font-['Times_New_Roman',serif] text-sm outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="collector@domain.com"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Timepiece Specifications */}
              <div className="space-y-3">
                <div className="border-b border-[#DFCFC0] pb-1.5">
                  <span className="text-[10px] uppercase tracking-[0.22em] font-semibold text-[#5C4529]">
                    02. Timepiece Specifications
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Brand &amp; Model *
                    </label>
                    <input
                      type="text"
                      required
                      value={brandModel}
                      onChange={(e) => setBrandModel(e.target.value)}
                      placeholder="e.g. Patek Philippe Nautilus"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Reference Number
                    </label>
                    <input
                      type="text"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="e.g. 5711/1A-010"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Preferred Dial Color
                    </label>
                    <input
                      type="text"
                      value={dialColor}
                      onChange={(e) => setDialColor(e.target.value)}
                      placeholder="e.g. Sunburst Blue, Panda, Olive"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <LuxuryDropdown
                    label="Case Material / Finish"
                    value={caseMaterial}
                    options={CASE_MATERIALS}
                    onChange={setCaseMaterial}
                  />

                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Case Size (mm)
                    </label>
                    <input
                      type="text"
                      value={caseSize}
                      onChange={(e) => setCaseSize(e.target.value)}
                      placeholder="e.g. 40 mm"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                      Bracelet / Strap Preference
                    </label>
                    <input
                      type="text"
                      value={strapPreference}
                      onChange={(e) => setStrapPreference(e.target.value)}
                      placeholder="e.g. Oystersteel, Alligator Leather"
                      className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <LuxuryDropdown
                    label="Condition"
                    value={condition}
                    options={CONDITION_OPTIONS}
                    onChange={setCondition}
                  />

                  <LuxuryDropdown
                    label="Scope"
                    value={scope}
                    options={SCOPE_OPTIONS}
                    onChange={setScope}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                    Target Budget / Price Range
                  </label>
                  <input
                    type="text"
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(e.target.value)}
                    placeholder="e.g. ₹25,00,000 – ₹32,00,000 (or Open to Market Valuation)"
                    className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none px-3 py-2 text-xs outline-none focus:border-[#5C4529]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#7A6E63] mb-1">
                    Additional Collector Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred production year, unpolished case requirement, specific delivery timeline, or engraving requests..."
                    className="w-full bg-[#EFE8DD]/70 border border-[#DFCFC0] text-[#2C241E] placeholder:text-[#A89887] rounded-none p-3 text-xs outline-none focus:border-[#5C4529] resize-none leading-relaxed"
                  />
                </div>
              </div>

              <div className="pt-1 space-y-2.5">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none py-3.5 px-6 text-xs tracking-[0.2em] uppercase font-semibold transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Registering Commission Dossier...</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare size={14} />
                      <span>Transmit Dossier &amp; Open WhatsApp</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-[#8C7A6B] flex items-center justify-center gap-1.5 text-center">
                  <ShieldCheck size={12} className="text-[#5C4529] shrink-0" />
                  <span>
                    Generates a formal Horologe Royale commission dossier linked directly to concierge.
                  </span>
                </p>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
