"use client";

import React, { useState, useEffect, useMemo } from "react";
import LegalDocumentView, { LegalClause } from "@/components/LegalDocumentView";
import { buildWhatsAppUrl } from "@/lib/siteSettingsHelpers";

interface ReturnPolicyViewProps {
  initialEmail?: string;
  initialWhatsapp?: string;
  initialWhatsappUrl?: string;
}

export default function ReturnPolicyView({
  initialEmail = "info@horologe.com",
  initialWhatsapp = "+91 99675 89330",
  initialWhatsappUrl = "https://wa.me/919967589330",
}: ReturnPolicyViewProps) {
  const [contact, setContact] = useState({
    footerEmail: initialEmail,
    footerWhatsapp: initialWhatsapp,
    whatsappUrl: initialWhatsappUrl,
  });

  useEffect(() => {
    fetch(`/api/settings?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.settings) {
          setContact({
            footerEmail: data.settings.footerEmail || initialEmail,
            footerWhatsapp: data.settings.footerWhatsapp || initialWhatsapp,
            whatsappUrl: data.settings.whatsappUrl || initialWhatsappUrl,
          });
        }
      })
      .catch(() => {});
  }, [initialEmail, initialWhatsapp, initialWhatsappUrl]);

  const officialEmail = contact.footerEmail || "info@horologe.com";
  const whatsappNumber = contact.footerWhatsapp || "+91 99675 89330";
  const whatsappHref = buildWhatsAppUrl(whatsappNumber, contact.whatsappUrl);

  const clauses: LegalClause[] = useMemo(
    () => [
      {
        id: "final-sale-standard",
        number: "01.",
        title: "Strict Luxury Inspection & Final Sale Standard",
        summary: "High-value collectible nature necessitates definitive closing upon delivery and acceptance.",
        importantNotice:
          "All timepiece sales are final once delivery has been accepted, except strictly in verified instances of transit casualty or independently certified mechanical authenticity discrepancy.",
        content: (
          <>
            <p>
              At <strong>HOROLOGE ROYALE by WATCH CARE</strong>, every certified timepiece in our catalog is an exceptional, high-value mechanical asset. Prior to entering our vault and subsequent transit dispatch, each reference undergoes an exhaustive, multi-point chronometric, metallurgical, and archival inspection by our master watchmakers.
            </p>
            <p>
              Because of the high-value, piece-unique, and collectible nature of high horology timepieces, all acquisitions are executed on a definitive <strong>Final Sale</strong> basis once delivered and accepted at the client&apos;s designated destination.
            </p>
            <p>
              Returns or exchanges are exclusively entertained under strict, pre-approved conditions:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
              <li>
                <strong>Verified Physical In-Transit Damage:</strong> Documented catastrophic structural damage incurred during insured armored courier transit prior to delivery acceptance.
              </li>
              <li>
                <strong>Proven Provenance or Authenticity Discrepancy:</strong> Material contradiction in verifiable serial numbers, caliber reference, or structural authenticity verified in writing by an authorized manufacture boutique.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "unboxing-video",
        number: "02.",
        title: "Mandatory Uncut Unboxing Video Requirement",
        summary: "Continuous, single-take video verification is required within 24 hours of delivery.",
        importantNotice:
          "Claims regarding transit damage, missing accessories, or package tampering must be reported within 24 hours of delivery accompanied by a continuous, uncut unboxing video. Claims without this proof will not be entertained.",
        content: (
          <>
            <p>
              Due to high courier security protocols and armored logistics underwriting guidelines, any client claim regarding physical transit damage, missing accessories (e.g. warranty card, extra links, manuals), or external carton tampering <strong>must strictly satisfy the following evidentiary protocol:</strong>
            </p>
            <div className="bg-[#FAF6F0] p-4 border border-[#5C4529]/20 space-y-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#5C4529] block">
                Required Unboxing Video Criteria:
              </span>
              <ol className="list-decimal pl-5 space-y-1 text-[#3E342B]">
                <li>
                  <strong>Uncut &amp; Continuous:</strong> A single, high-definition, unedited, continuous video recording with zero cuts, pauses, or digital alterations.
                </li>
                <li>
                  <strong>Outer Packaging Check:</strong> The video must begin prior to opening, clearly focusing on the undamaged outer courier flyer, security tape, tamper-evident seals, and the legible Air Waybill (AWB) tracking label.
                </li>
                <li>
                  <strong>Unsealing Process:</strong> The unboxing, opening of the outer delivery carton, removal of the presentation case, and reveal of the timepiece must be recorded continuously in-frame.
                </li>
              </ol>
            </div>
            <p>
              The unboxing video and written notification must be submitted via email to{" "}
              <a
                href={`mailto:${officialEmail}`}
                className="text-[#5C4529] underline font-medium"
              >
                {officialEmail}
              </a>{" "}
              or our Concierge Desk within <strong>24 hours of the delivery timestamp</strong> recorded by the logistics provider. In the absence of continuous video documentation, courier claims cannot be underwritten and will be summarily declined.
            </p>
          </>
        ),
      },
      {
        id: "non-returnable-conditions",
        number: "03.",
        title: "Non-Returnable Conditions & Exclusions",
        summary: "Clear exclusions governing buyer remorse, subjective preferences, and post-delivery wear.",
        content: (
          <>
            <p>
              Horologe Royale strictly does not authorize returns, exchanges, or cancellations for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
              <li>
                <strong>Buyer&apos;s Remorse or Change of Mind:</strong> Reversals of personal preference or market fluctuation post-confirmation.
              </li>
              <li>
                <strong>Wrist Sizing &amp; Ergonomic Fit:</strong> Lug-to-lug proportions, case thickness, or bracelet link adjustments. We provide detailed millimeter specifications on every timepiece catalog sheet prior to acquisition.
              </li>
              <li>
                <strong>Pre-Disclosed Vintage &amp; Pre-Owned Characteristics:</strong> Micro-hairlines, light patina, or dial aging inherent to vintage references that were documented in high-resolution photography and catalog condition reports prior to acquisition.
              </li>
              <li>
                <strong>Post-Delivery Shock, Drop, or Water Ingress:</strong> Any physical trauma, impact, magnetic exposure, or water submersion occurring after physical handover.
              </li>
              <li>
                <strong>Third-Party Intervention:</strong> Timepieces opened, adjusted, regulated, or modified by any third-party watchmaker, jeweler, or boutique outside Horologe Royale&apos;s certified atelier.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "restocking-and-refunds",
        number: "04.",
        title: "Approved Inspection, Restocking & Refund Processing",
        summary: "Master horologist inspection, insured armored reverse logistics, and deduction protocols.",
        importantNotice:
          "Authorized returns are subject to a 10% restocking and re-certification fee, alongside deduction of actual two-way armored transit and gateway settlement charges.",
        content: (
          <>
            <p>
              If an exceptional return is authorized in formal writing by the Horologe Royale Directorate:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#3E342B]">
              <li>
                <strong>Insured Armored Return Transit:</strong> The client must dispatch the timepiece exclusively through Horologe Royale&apos;s nominated insured armored logistics partner. Reverse shipments organized via unapproved postal or generic parcel services will be refused at our boutique vault.
              </li>
              <li>
                <strong>Complete Provenance Retention:</strong> The timepiece must arrive in 100% unworn, unaltered condition, accompanied by all presentation boxes, booklets, manufacture warranty cards, factory hang-tags, and serialized accessories.
              </li>
              <li>
                <strong>Master Atelier Re-Certification:</strong> Upon vault intake in Mumbai, our master watchmakers conduct a 48-hour mechanical diagnostic to verify movement integrity, escapement rate, and serial component matching.
              </li>
              <li>
                <strong>Deductions &amp; Financial Settlement:</strong> Approved refunds will be processed minus incurred two-way armored freight insurance, non-recoverable payment gateway settlement charges, and a <strong>10% re-certification and restocking fee</strong> to account for archival processing.
              </li>
              <li>
                <strong>Refund Timeline:</strong> Net authorized refunds are credited strictly to the originating bank account or payment method within <strong>7 to 14 business days</strong> following successful diagnostic sign-off.
              </li>
            </ol>
          </>
        ),
      },
    ],
    [officialEmail]
  );

  return (
    <LegalDocumentView
      documentRef="HR-GOV-RET-2026"
      breadcrumbTitle="RETURN & EXCHANGE POLICY"
      title="Return & Exchange Policy"
      subtitle="HOROLOGE ROYALE by WATCH CARE • BOUTIQUE GOVERNANCE STANDARDS"
      effectiveDate="November 2026"
      jurisdiction="Mumbai, Maharashtra, India"
      clauses={clauses}
      initialEmail={officialEmail}
      initialWhatsapp={whatsappNumber}
      initialWhatsappUrl={whatsappHref}
    />
  );
}
