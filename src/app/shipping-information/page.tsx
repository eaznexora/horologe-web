import type { Metadata } from "next";
import LegalDocumentView, { LegalClause } from "@/components/LegalDocumentView";

export const metadata: Metadata = {
  title: "Shipping & Armored Delivery Information | HOROLOGE ROYALE",
  description:
    "Review official high-value armored transit protocols, insured delivery timelines, and handover standards at Horologe Royale by Watch Care (Mumbai, Maharashtra).",
};

const SHIPPING_CLAUSES: LegalClause[] = [
  {
    id: "armored-logistics",
    number: "01.",
    title: "Insured High-Value Armored & Priority Logistics",
    summary: "Dedicated high-value vault transit underwriters with 100% replacement valuation coverage.",
    importantNotice:
      "Every certified timepiece dispatches exclusively through specialized armored and high-value logistics carriers underwritten to 100% of the invoice acquisition value.",
    content: (
      <>
        <p>
          At <strong>HOROLOGE ROYALE by WATCH CARE</strong>, we recognize that acquiring high horology is a matter of exceptional personal and financial significance. Standard postal and generic freight networks are never utilized for our vault shipments.
        </p>
        <p>
          Every timepiece is assigned to vetted, tier-one armored logistics and secured priority networks, including <strong>BVC Logistics, Sequel Logistics, and Blue Dart Apex High-Value Vault Transport</strong>.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>100% Comprehensive Transit Insurance:</strong> All shipments carry full, underwritten all-risk marine and transit insurance coverage up to the full invoice value, protecting the client against loss, vehicle accident, or in-transit casualty.
          </li>
          <li>
            <strong>Discrete Outer Labeling:</strong> Neither the outer transit box nor the Air Waybill (AWB) mentions words like &ldquo;Rolex&rdquo;, &ldquo;Watch&rdquo;, &ldquo;Diamonds&rdquo;, or &ldquo;Gold&rdquo;. Sender information reads discreetly as legal entity &ldquo;Watch Care Services&rdquo; to eliminate courier interception risks.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "processing-and-timelines",
    number: "02.",
    title: "Processing, KYC & Dispatch Timelines",
    summary: "Atelier dispatch within 24–72 business hours post-settlement and statutory PAN clearance.",
    importantNotice:
      "Orders dispatch following banking settlement clearance (Razorpay / Smart Collect) and completion of mandatory Indian PAN/KYC verification.",
    content: (
      <>
        <p>
          Once your reservation is submitted:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Financial Settlement &amp; Escrow Verification:</strong> Electronic payments processed through Razorpay or direct bank wires into Smart Collect virtual accounts must be fully cleared and settled by our banking partner.
          </li>
          <li>
            <strong>Mandatory KYC Clearance:</strong> Under Indian Income Tax Rule 114B, clients acquiring timepieces meeting statutory reporting values must submit valid Permanent Account Number (PAN) details and identity verification before packaging unsealing.
          </li>
          <li>
            <strong>Pre-Dispatch Diagnostic:</strong> Our master watchmaker conducts a final 24-hour power reserve and amplitude audit to verify chronometric accuracy before affixing our serialized tamper-evident seal.
          </li>
          <li>
            <strong>Dispatch Window:</strong> Shipments are dispatched within <strong>24 to 72 business hours</strong> (excluding Sundays and national bank holidays). Transit times to major metros typically range between 2 to 4 business days.
          </li>
        </ol>
        <p className="text-xs text-[#7A6C5E] italic">
          Horologe Royale is not liable for logistics delays caused by extreme weather, civil disruptions, airport security screenings, or force majeure events beyond our direct control.
        </p>
      </>
    ),
  },
  {
    id: "tamper-evident-packaging",
    number: "03.",
    title: "Tamper-Evident Packaging & Serialized Security Tag",
    summary: "Multi-layer security cartons, reinforced tape, and unbroken serialized watch tags.",
    content: (
      <>
        <p>
          To ensure vault-fresh provenance upon delivery, all shipments are secured utilizing a proprietary three-layer protective architecture:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Inner Collector Presentation Case:</strong> Handcrafted Horologe Royale wooden vault box, housing the timepiece, warranty documentation, and provenance certificates.
          </li>
          <li>
            <strong>Serialized Tamper-Evident Tag:</strong> A numbered, micro-wire security tag locked around the timepiece bracelet or lug assembly.
          </li>
          <li>
            <strong>Discreet Reinforced Outer Carton:</strong> Heavy-gauge impact-resistant packaging sealed with fiber-reinforced, tamper-evident security tape that reveals an indelible void pattern if heated, sliced, or peeled.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "delivery-verification",
    number: "04.",
    title: "Mandatory OTP & Government ID Verification at Delivery",
    summary: "Secure in-person handover protocol; risk of loss transfers upon validated sign-off.",
    importantNotice:
      "Deliveries are made strictly in person to the designated consignee upon valid Government-issued Photo ID verification and OTP confirmation. Risk of loss transfers definitively upon delivery acceptance.",
    content: (
      <>
        <p>
          Due to armored underwriter requirements, our courier personnel adhere to a strict handover protocol:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>No Third-Party / Gate Drops:</strong> Parcels will never be left at unattended doorsteps, with building security guards, or with unauthorized neighbors without written consignee pre-clearance.
          </li>
          <li>
            <strong>Government Photo ID &amp; OTP:</strong> The consignee must present a valid Government-issued Photo ID (Aadhaar, Passport, PAN Card, or Driving License) matching the order name, and provide the one-time passcode (OTP) transmitted to their registered phone number.
          </li>
          <li>
            <strong>Transfer of Risk:</strong> Complete title and risk of loss transfer to the client immediately upon physical delivery execution and signature confirmation.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "unboxing-video-protocol",
    number: "05.",
    title: "Uncut Unboxing Video & 24-Hour Transit Reporting",
    summary: "Mandatory evidentiary protocol for courier damage, missing links, or external tampering.",
    importantNotice:
      "Clients must record a single, continuous, unedited unboxing video prior to opening outer courier seals. Transit discrepancies must be reported within 24 hours of delivery.",
    content: (
      <>
        <p>
          Before signing the courier receipt, examine the exterior box. If you observe tear marks, box compression, or breached security tape, request the courier to note the damage on the delivery sheet or refuse acceptance.
        </p>
        <p>
          If delivery is accepted, the client must record a <strong>continuous, uncut unboxing video</strong> adhering strictly to our published evidentiary standard:
        </p>
        <ol className="list-decimal pl-5 space-y-1 text-xs text-[#3E342B]">
          <li>Camera must show all 6 sides of the unopened outer courier flyer and the legible Air Waybill label.</li>
          <li>The unsealing of the carton, opening of the vault box, and inspection of the serialized security tag must occur continuously in frame with zero cuts, pauses, or camera repositioning.</li>
          <li>Any claim of transit damage or missing documentation must be transmitted to <a href="mailto:info@horologe.com" className="text-[#5C4529] underline font-medium">info@horologe.com</a> within <strong>24 hours of the delivery timestamp</strong>. Without continuous unboxing footage, armored insurance claims cannot be processed.</li>
        </ol>
      </>
    ),
  },
  {
    id: "pan-india-and-salon-pickup",
    number: "06.",
    title: "Pan-India Coverage & Private Salon Handover",
    summary: "Complimentary armored delivery across all major Indian metros or private viewing in Mumbai.",
    content: (
      <>
        <p>
          Horologe Royale provides <strong>complimentary insured delivery</strong> across all Tier-1 and Tier-2 Indian metropolitan territories, including Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad, and over 19,000 serviceable Indian pincodes.
        </p>
        <div className="bg-[#FAF6F0] p-4 border border-[#5C4529]/20 space-y-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-[#5C4529] block">
            Private Salon Handover Option:
          </span>
          <p className="text-[#3E342B]">
            Clients who prefer an intimate, personal handover are warmly invited to collect their timepiece by appointment at our private salon atelier in Mumbai, Maharashtra. Our concierge team prepares a dedicated hands-on sizing session, horological documentation review, and complimentary celebratory refreshments.
          </p>
        </div>
      </>
    ),
  },
];

export default function ShippingInformationPage() {
  return (
    <LegalDocumentView
      documentRef="HR-GOV-SHP-2026"
      breadcrumbTitle="SHIPPING INFORMATION"
      title="Shipping & Armored Delivery Information"
      subtitle="HOROLOGE ROYALE by WATCH CARE • SALON GOVERNANCE STANDARDS"
      effectiveDate="November 2026"
      jurisdiction="Mumbai, Maharashtra, India"
      clauses={SHIPPING_CLAUSES}
    />
  );
}
