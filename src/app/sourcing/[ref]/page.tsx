import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { ArrowLeft, Calendar, ShieldCheck, Sparkles, Watch } from "lucide-react";
import PrintDossierButton from "@/components/sourcing/PrintDossierButton";
import { connectToDatabase } from "@/lib/mongodb";
import { Inquiry, ISourcingSpecs } from "@/models/Inquiry";
import { formatINR } from "@/lib/currency";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  params: Promise<{ ref: string }>;
}

async function resolveSiteOrigin(): Promise<string> {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, "");
  }

  try {
    const hdrs = await headers();
    const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
    const proto = hdrs.get("x-forwarded-proto") || "https";
    if (host) {
      return `${proto}://${host}`;
    }
  } catch {
    // Fallback below
  }

  return "https://horologeroyale.com";
}

function toAbsoluteUrl(assetPath: string | undefined, origin: string): string {
  const target = assetPath?.trim() || "/assets/Rolex Daytona.png";
  if (/^https?:\/\//i.test(target)) {
    return target;
  }
  const normalizedPath = (target.startsWith("/") ? target : `/${target}`).replace(
    / /g,
    "%20"
  );
  return `${origin}${normalizedPath}`;
}

function formatCommissionDate(dateVal?: Date | string): string {
  if (!dateVal) return "Active Commission";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "Active Commission";
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "Active Commission";
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { ref } = await params;
  const dossierCode = ref.trim().toUpperCase();

  try {
    await connectToDatabase();
    const record = await Inquiry.findOne({
      dossierRef: dossierCode,
      type: "bespoke_sourcing",
    }).lean();

    if (!record) {
      return {
        title: "Commission Dossier Not Found | HOROLOGE ROYALE",
      };
    }

    const origin = await resolveSiteOrigin();
    const specs: ISourcingSpecs = record.sourcingSpecs || {
      brandModel: record.timepiece?.title || "Certified Luxury Timepiece",
    };

    const summaryParts = [
      specs.brandModel || record.timepiece?.title,
      specs.reference ? `Ref. ${specs.reference}` : null,
      specs.dialColor ? `${specs.dialColor} Dial` : null,
      specs.condition || null,
      specs.scope || null,
      specs.targetBudget ? `Budget: ${specs.targetBudget}` : null,
    ].filter(Boolean);

    const title = `Private Commission Dossier ${dossierCode} | HOROLOGE ROYALE`;
    const description =
      summaryParts.join(" • ") ||
      "Official Horologe Royale Bespoke Timepiece Sourcing Dossier.";
    const ogImageUrl = toAbsoluteUrl(record.timepiece?.image, origin);
    const canonicalUrl = `${origin}/sourcing/${dossierCode}`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: "Horologe Royale by Watch Care",
        type: "website",
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: specs.brandModel || record.timepiece?.title || title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch {
    return {
      title: `Private Commission Dossier ${dossierCode} | HOROLOGE ROYALE`,
      description: "Horologe Royale Private Bespoke Sourcing Dossier.",
    };
  }
}

export default async function BespokeSourcingDossierPage({ params }: PageProps) {
  const { ref } = await params;
  const dossierCode = ref.trim().toUpperCase();

  await connectToDatabase();
  const rawRecord = await Inquiry.findOne({
    dossierRef: dossierCode,
    type: "bespoke_sourcing",
  }).lean();

  if (!rawRecord) {
    notFound();
  }

  const record = JSON.parse(JSON.stringify(rawRecord));
  const specs: ISourcingSpecs = record.sourcingSpecs || {
    brandModel: record.timepiece?.title || "Bespoke Commission",
  };

  const specRows = [
    { label: "Brand & Model", value: specs.brandModel || "—" },
    {
      label: "Reference Number",
      value: specs.reference || record.timepiece?.reference || "Flexible / Open",
    },
    {
      label: "Preferred Dial Color",
      value: specs.dialColor || "Open to Recommendation",
    },
    {
      label: "Case Material / Finish",
      value: specs.caseMaterial || "Open to Preference",
    },
    { label: "Case Size (mm)", value: specs.caseSize || "Factory Standard" },
    {
      label: "Bracelet / Strap",
      value: specs.strapPreference || "Factory Configuration",
    },
    { label: "Condition Grade", value: specs.condition || "Collector Grade" },
    {
      label: "Provenance Scope",
      value: specs.scope || "Full Set — Box & Papers",
    },
    { label: "Target Budget", value: specs.targetBudget || "Upon Valuation" },
  ];

  const statusLabel =
    record.status === "resolved"
      ? "SOURCING COMPLETED"
      : record.status === "in_review"
        ? "ACTIVE VAULT SEARCH"
        : "COMMISSION RECEIVED";

  return (
    <div className="min-h-screen bg-[#E7DDD2] text-[#2C241E] font-sans antialiased selection:bg-[#5C4529] selection:text-[#FAF6F0]">
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          .dossier-sheet {
            box-shadow: none !important;
            border: 1px solid #5C4529 !important;
            margin: 0 auto !important;
            padding: 20px 26px !important;
            max-width: 100% !important;
            width: 100% !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
        }
      `}</style>

      {/* Screen-Only Minimal Certificate Action Strip (Matches /invoice/[orderNumber]) */}
      <div className="no-print sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#DFCFC0] px-4 sm:px-8 py-3">
        <div className="max-w-[850px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            href={
              record.timepiece?.slug
                ? `/timepiece/${record.timepiece.slug}`
                : "/"
            }
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#5C4529] hover:text-[#2C241E] font-semibold transition-colors"
          >
            <ArrowLeft size={13} />
            <span>
              {record.timepiece?.slug
                ? "Back to Reference Timepiece"
                : "Return to Horologe Royale"}
            </span>
          </Link>

          <PrintDossierButton />
        </div>
      </div>

      {/* Standalone Dossier Document Canvas */}
      <main className="py-8 sm:py-12 px-3 sm:px-6 flex justify-center print:py-0 print:px-0">
        <article className="dossier-sheet w-full max-w-[850px] bg-[#FAF6F0] border-2 border-[#5C4529]/75 shadow-[0_12px_48px_rgba(44,36,30,0.12)] rounded-none p-6 sm:p-10 md:p-12 space-y-8">
          {/* Formal Masthead with Horologe Royale Crest */}
          <header className="border-b-2 border-[#5C4529] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 border border-[#D4C6B3] p-1.5 bg-white flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="Horologe Royale Crest"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#5C4529] font-semibold flex items-center gap-1.5">
                  <Sparkles size={12} />
                  HOROLOGE ROYALE by WATCH CARE • PRIVATE COMMISSION DESK
                </span>
                <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl text-[#2C241E] uppercase tracking-tight leading-tight">
                  Bespoke Sourcing Dossier
                </h1>
                <p className="text-xs sm:text-sm text-[#7A6C5E] font-light">
                  Commissioned For:{" "}
                  <span className="font-medium text-[#2C241E]">
                    {record.name}
                  </span>
                </p>
              </div>
            </div>

            <div className="bg-[#EFE8DD] border border-[#DFCFC0] px-5 py-3.5 min-w-[230px] space-y-1.5 shrink-0">
              <div>
                <span className="block text-[9px] uppercase tracking-[0.2em] text-[#8C7A6B]">
                  Dossier Reference
                </span>
                <span className="font-['Times_New_Roman',serif] text-xl font-bold text-[#2C241E] tracking-wide">
                  {record.dossierRef}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#DFCFC0]/90 text-[10px]">
                <span className="uppercase tracking-wider font-semibold text-[#5C4529]">
                  {statusLabel}
                </span>
                <span className="text-[#7A6C5E] inline-flex items-center gap-1">
                  <Calendar size={11} />
                  {formatCommissionDate(record.createdAt)}
                </span>
              </div>
            </div>
          </header>

          {/* Reference Timepiece Provenance Card */}
          {record.timepiece && (
            <section className="space-y-2.5">
              <span className="block text-[10px] uppercase tracking-[0.22em] font-semibold text-[#5C4529]">
                Reference Timepiece Anchor
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-[#EFE8DD]/75 border border-[#DFCFC0]">
                <div className="w-20 h-20 bg-white border border-[#DFCFC0] shrink-0 overflow-hidden">
                  <img
                    src={record.timepiece.image || "/assets/Rolex Daytona.png"}
                    alt={record.timepiece.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <span className="text-[10px] uppercase tracking-widest text-[#7A6C5E] block">
                    {record.timepiece.brand || "Horologe Royale Vault"}
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl text-[#2C241E] font-medium">
                    {record.timepiece.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#5C4529]">
                    <span className="font-['Times_New_Roman',serif]">
                      Ref. {record.timepiece.reference || "HR-VAULT"}
                    </span>
                    {Number(record.timepiece.price) > 0 && (
                      <span className="font-['Times_New_Roman',serif] font-semibold">
                        Listed Reference:{" "}
                        {formatINR(Number(record.timepiece.price))}
                      </span>
                    )}
                  </div>
                </div>

                {record.timepiece.slug && (
                  <Link
                    href={`/timepiece/${record.timepiece.slug}`}
                    className="no-print inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-[#5C4529] text-xs uppercase tracking-[0.16em] text-[#2C241E] hover:bg-[#E2D6C6] transition-colors shrink-0"
                  >
                    <Watch size={13} />
                    <span>Inspect Reference</span>
                  </Link>
                )}
              </div>
            </section>
          )}

          {/* Full Watch Specification Matrix */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-2">
              <span className="text-[10px] uppercase tracking-[0.22em] font-semibold text-[#5C4529]">
                Commissioned Specification Matrix
              </span>
              <span className="text-[10px] uppercase tracking-widest text-[#8C7A6B]">
                72-Point Vault Authentication Protocol
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#DFCFC0] border border-[#DFCFC0]">
              {specRows.map((row) => (
                <div key={row.label} className="bg-white/95 p-4 space-y-1">
                  <span className="block text-[9px] uppercase tracking-[0.2em] text-[#8C7A6B] font-medium">
                    {row.label}
                  </span>
                  <span className="block font-serif text-sm sm:text-base text-[#2C241E] font-medium break-words">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            {specs.notes && (
              <div className="bg-[#EFE8DD]/60 border-l-2 border-[#5C4529] p-4 space-y-1">
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#5C4529] font-semibold">
                  Collector Notes &amp; Provenance Preferences
                </span>
                <p className="text-xs sm:text-sm text-[#3E342B] leading-relaxed whitespace-pre-line">
                  {specs.notes}
                </p>
              </div>
            )}
          </section>

          {/* Governance & Authenticity Guarantee */}
          <footer className="border-t border-[#DFCFC0] pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#7A6C5E]">
            <div className="flex items-start gap-2.5 max-w-xl">
              <ShieldCheck
                size={16}
                className="text-[#5C4529] shrink-0 mt-0.5"
              />
              <p className="leading-relaxed">
                Every timepiece sourced under commission undergoes Horologe Royale&apos;s comprehensive chronometric, metallurgical, and archival provenance certification prior to armored handover.
              </p>
            </div>

            <span className="font-['Times_New_Roman',serif] text-[11px] uppercase tracking-widest text-[#5C4529] shrink-0">
              Mumbai • Kuala Lumpur • Dubai
            </span>
          </footer>
        </article>
      </main>
    </div>
  );
}
