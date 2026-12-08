"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  FileText,
  Clock,
  MapPin,
  ArrowRight,
  Phone,
  Mail,
  ChevronDown,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { buildWhatsAppUrl } from "@/lib/siteSettingsHelpers";

export interface LegalClause {
  id: string;
  number: string; // e.g. "01."
  title: string;
  summary?: string;
  content: React.ReactNode;
  importantNotice?: string;
}

export interface LegalDocumentProps {
  documentRef: string; // e.g. "HR-GOV-RET-2026"
  breadcrumbTitle: string; // e.g. "RETURN & EXCHANGE POLICY"
  title: string; // e.g. "Return & Exchange Policy"
  subtitle?: string;
  effectiveDate: string; // e.g. "November 2026"
  jurisdiction?: string; // "Mumbai, Maharashtra, India"
  clauses: LegalClause[];
  initialEmail?: string;
  initialWhatsapp?: string;
  initialWhatsappUrl?: string;
}

export default function LegalDocumentView({
  documentRef,
  breadcrumbTitle,
  title,
  subtitle = "HOROLOGE ROYALE by WATCH CARE • BOUTIQUE GOVERNANCE STANDARDS",
  effectiveDate,
  jurisdiction = "Mumbai, Maharashtra, India",
  clauses,
  initialEmail = "info@horologe.com",
  initialWhatsapp = "+91 99675 89330",
  initialWhatsappUrl = "https://wa.me/919967589330",
}: LegalDocumentProps) {
  const [activeSection, setActiveSection] = useState<string>(clauses[0]?.id || "");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [directEmail, setDirectEmail] = useState<string>(initialEmail);
  const [whatsappDisplay, setWhatsappDisplay] = useState<string>(initialWhatsapp);
  const [whatsappHref, setWhatsappHref] = useState<string>(
    buildWhatsAppUrl(initialWhatsapp, initialWhatsappUrl)
  );

  useEffect(() => {
    fetch(`/api/settings?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.settings) {
          const s = data.settings;
          if (s.footerEmail) {
            setDirectEmail(s.footerEmail);
          }
          if (s.footerWhatsapp) {
            setWhatsappDisplay(s.footerWhatsapp);
          }
          setWhatsappHref(buildWhatsAppUrl(s.footerWhatsapp, s.whatsappUrl));
        }
      })
      .catch(() => {});
  }, []);

  // Active section scroll tracking
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 200;
      for (const clause of clauses) {
        const el = document.getElementById(clause.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(clause.id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [clauses]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      const offset = 110;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = el.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#E7DDD2] text-[#2C241E] flex flex-col font-sans selection:bg-[#5C4529] selection:text-[#FAF6F0]">
      <Header />

      <main className="flex-1 pt-24 sm:pt-28 md:pt-32 pb-20">
        {/* Editorial Hero Header */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 mb-8 sm:mb-12">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-[10px] sm:text-xs uppercase tracking-[0.25em] text-[#7A6C5E] font-medium mb-3">
            <Link href="/" className="hover:text-[#2C241E] transition-colors">
              Maison
            </Link>
            <span>/</span>
            <span className="text-[#5C4529] font-semibold">{breadcrumbTitle}</span>
          </div>

          {/* Document Headline */}
          <div className="border-b border-[#5C4529]/20 pb-6 sm:pb-8">
            <span className="block text-[11px] sm:text-xs tracking-[0.2em] uppercase font-semibold text-[#5C4529] mb-2">
              {subtitle}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#2C241E] font-normal tracking-tight uppercase mb-4">
              {title}
            </h1>

            {/* Document Metadata Badges */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs text-[#7A6C5E] pt-1">
              <div className="flex items-center gap-1.5 bg-[#EFE8DD] border border-[#5C4529]/15 px-3 py-1.5 rounded-none">
                <Clock className="w-3.5 h-3.5 text-[#5C4529]" />
                <span className="uppercase tracking-wider text-[11px]">
                  Effective: <span className="font-['Times_New_Roman',serif] font-bold text-[#2C241E]">{effectiveDate}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#EFE8DD] border border-[#5C4529]/15 px-3 py-1.5 rounded-none">
                <FileText className="w-3.5 h-3.5 text-[#5C4529]" />
                <span className="uppercase tracking-wider text-[11px]">
                  Ref: <span className="font-['Times_New_Roman',serif] font-bold text-[#2C241E]">{documentRef}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#EFE8DD] border border-[#5C4529]/15 px-3 py-1.5 rounded-none">
                <MapPin className="w-3.5 h-3.5 text-[#5C4529]" />
                <span className="uppercase tracking-wider text-[11px]">
                  Jurisdiction: <span className="font-medium text-[#2C241E]">{jurisdiction}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Content Layout: Sticky Sidebar (Desktop) + Structured Cards */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          {/* Mobile Quick Jump Dropdown */}
          <div className="lg:hidden mb-6 sticky top-20 z-30">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-full flex items-center justify-between p-3.5 bg-[#EFE8DD] border border-[#5C4529]/30 text-xs uppercase tracking-widest font-semibold text-[#2C241E] shadow-sm rounded-none"
            >
              <div className="flex items-center gap-2 truncate">
                <span className="text-[#5C4529]">Jump to Clause:</span>
                <span className="truncate">
                  {clauses.find((c) => c.id === activeSection)?.title || "Select Section"}
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#5C4529] transition-transform duration-200 shrink-0 ${
                  mobileMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {mobileMenuOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-[#FAF6F0] border border-[#5C4529]/30 shadow-xl max-h-72 overflow-y-auto divide-y divide-[#5C4529]/10 rounded-none z-40">
                {clauses.map((clause) => (
                  <button
                    key={clause.id}
                    type="button"
                    onClick={() => scrollToSection(clause.id)}
                    className={`w-full text-left p-3 text-xs uppercase tracking-wider transition-colors flex items-center justify-between ${
                      activeSection === clause.id
                        ? "bg-[#5C4529] text-[#FAF6F0] font-semibold"
                        : "text-[#2C241E] hover:bg-[#EFE8DD]"
                    }`}
                  >
                    <span>
                      <span className="font-['Times_New_Roman',serif] font-bold mr-2">
                        {clause.number}
                      </span>
                      {clause.title}
                    </span>
                    {activeSection === clause.id && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Desktop Sticky Index Column (4 cols) */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-28 self-start space-y-4">
              <div className="p-5 bg-[#EFE8DD] border border-[#5C4529]/20 rounded-none shadow-xs space-y-3">
                <div className="flex items-center gap-2 pb-2.5 border-b border-[#5C4529]/20">
                  <span className="w-2 h-2 bg-[#5C4529] inline-block" />
                  <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#2C241E]">
                    Document Index
                  </span>
                </div>

                <nav className="space-y-1">
                  {clauses.map((clause) => {
                    const isActive = activeSection === clause.id;
                    return (
                      <button
                        key={clause.id}
                        type="button"
                        onClick={() => scrollToSection(clause.id)}
                        className={`w-full text-left py-2 px-3 text-xs tracking-wider transition-all cursor-pointer rounded-none flex items-start gap-2.5 ${
                          isActive
                            ? "bg-[#5C4529] text-[#FAF6F0] font-medium shadow-xs"
                            : "text-[#3E342B] hover:bg-[#E7DDD2] hover:text-[#2C241E]"
                        }`}
                      >
                        <span
                          className={`font-['Times_New_Roman',serif] font-bold text-sm shrink-0 leading-none pt-0.5 ${
                            isActive ? "text-[#FAF6F0]" : "text-[#5C4529]"
                          }`}
                        >
                          {clause.number}
                        </span>
                        <span className="truncate uppercase text-[11px] leading-relaxed">
                          {clause.title}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Direct Concierge Prompt */}
              <div className="p-4 bg-[#FAF6F0] border border-[#5C4529]/25 rounded-none space-y-2">
                <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#5C4529] block">
                  Questions on Governance?
                </span>
                <p className="text-xs text-[#7A6C5E] leading-relaxed">
                  Our Concierge Director and legal compliance desk are available for verified collector inquiries.
                </p>
                <Link
                  href="/concierge"
                  className="inline-flex items-center gap-1.5 text-xs text-[#5C4529] font-semibold uppercase tracking-wider hover:text-[#2C241E] border-b border-[#5C4529]/40 pb-0.5 pt-1"
                >
                  <span>Connect with Concierge</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </aside>

            {/* Document Clauses Container (8 cols) */}
            <div className="lg:col-span-8 space-y-6 sm:space-y-8">
              {clauses.map((clause) => (
                <section
                  key={clause.id}
                  id={clause.id}
                  className="bg-[#EFE8DD] border border-[#5C4529]/20 p-6 sm:p-8 md:p-10 rounded-none shadow-xs space-y-4 scroll-mt-28"
                >
                  {/* Clause Header */}
                  <div className="flex items-baseline gap-3 pb-3 border-b border-[#5C4529]/15">
                    <span className="font-['Times_New_Roman',serif] text-2xl sm:text-3xl md:text-4xl font-bold text-[#5C4529]">
                      {clause.number}
                    </span>
                    <h2 className="font-serif text-lg sm:text-xl md:text-2xl text-[#2C241E] font-normal uppercase tracking-wide leading-snug">
                      {clause.title}
                    </h2>
                  </div>

                  {/* Summary / Sub-lead if available */}
                  {clause.summary && (
                    <p className="text-xs sm:text-sm font-medium uppercase tracking-wider text-[#5C4529]">
                      {clause.summary}
                    </p>
                  )}

                  {/* Highlight Callout Box for Strict Rules */}
                  {clause.importantNotice && (
                    <div className="p-4 bg-[#E7DDD2] border-l-2 border-[#5C4529] text-xs text-[#2C241E] leading-relaxed space-y-1">
                      <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#5C4529] text-[11px]">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Critical Legal Stipulation</span>
                      </div>
                      <p>{clause.importantNotice}</p>
                    </div>
                  )}

                  {/* Clause Prose Content */}
                  <div className="text-xs sm:text-[13px] md:text-sm text-[#3E342B] leading-relaxed space-y-3 font-normal">
                    {clause.content}
                  </div>
                </section>
              ))}

              {/* Bottom Concierge Assistance Card */}
              <div className="bg-[#FAF6F0] border-2 border-[#5C4529]/30 p-6 sm:p-8 rounded-none space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#5C4529]/20">
                  <div>
                    <span className="text-[10px] sm:text-xs uppercase tracking-[0.22em] text-[#5C4529] font-bold block mb-1">
                      Private Client Governance &amp; Escrow
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl text-[#2C241E] uppercase font-normal">
                      Need Dedicated Assistance?
                    </h3>
                  </div>

                  <Link
                    href="/concierge"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] text-xs uppercase tracking-widest font-semibold transition-colors rounded-none shadow-xs shrink-0"
                  >
                    <span>Contact Private Concierge</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs text-[#7A6C5E]">
                  <div>
                    <span className="block font-semibold uppercase tracking-wider text-[#2C241E] mb-0.5">
                      Operational Headquarters
                    </span>
                    <p className="leading-snug">
                      Watch Care India<br />
                      Mumbai, Maharashtra, India
                    </p>
                  </div>
                  <div>
                    <span className="block font-semibold uppercase tracking-wider text-[#2C241E] mb-0.5">
                      Direct Inquiries
                    </span>
                    <a
                      href={`mailto:${directEmail}`}
                      className="hover:text-[#5C4529] underline transition-colors block"
                    >
                      {directEmail}
                    </a>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#5C4529] underline transition-colors block mt-0.5"
                    >
                      {whatsappDisplay}
                    </a>
                  </div>
                  <div>
                    <span className="block font-semibold uppercase tracking-wider text-[#2C241E] mb-0.5">
                      Dispute Arbitration
                    </span>
                    <p className="leading-snug">
                      Exclusive Jurisdiction:<br />
                      High Court of Judicature at Bombay
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer hideTopStrip />
    </div>
  );
}
