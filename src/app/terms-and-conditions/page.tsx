import type { Metadata } from "next";
import LegalDocumentView, { LegalClause } from "@/components/LegalDocumentView";

export const metadata: Metadata = {
  title: "Terms & Conditions | HOROLOGE ROYALE",
  description:
    "Official Terms & Conditions governing luxury timepiece acquisitions and private client services at Horologe Royale by Watch Care (Mumbai, Maharashtra).",
};

const TERMS_CLAUSES: LegalClause[] = [
  {
    id: "independent-dealer-disclaimer",
    number: "01.",
    title: "Independent Horological Dealer (No Brand Affiliation)",
    summary: "Clear statement of independent secondary-market purveyor status.",
    importantNotice:
      "HOROLOGE ROYALE by WATCH CARE is an independent luxury watch dealer and is not affiliated with, authorized, endorsed, or sponsored by Rolex, Patek Philippe, Audemars Piguet, Omega, or any watch manufacturer.",
    content: (
      <>
        <p>
          <strong>HOROLOGE ROYALE by WATCH CARE</strong> is an independent luxury horology maison, secondary-market curator, and collector atelier operating out of Mumbai, Maharashtra, India.
        </p>
        <p>
          Horologe Royale is not an authorized distributor, boutique, or licensed agent of, nor affiliated with, sponsored by, or endorsed by <em>Rolex S.A., Montres Tudor SA, Patek Philippe SA, Audemars Piguet Holding SA, The Swatch Group (Omega, Breguet, Blancpain), Richemont Group (Cartier, IWC Schaffhausen, Jaeger-LeCoultre, Vacheron Constantin)</em>, or any other Swiss, German, or international watch manufacturer.
        </p>
        <p>
          All brand names, trademarks, model designations, crests, and registered logos displayed across our platform belong strictly to their respective intellectual property owners and are referenced solely for descriptive, identification, and horological provenance purposes under fair reference doctrine.
        </p>
      </>
    ),
  },
  {
    id: "availability-and-acceptance",
    number: "02.",
    title: "Piece-Unique Availability & Order Acceptance",
    summary: "Reservation confirmation is contingent upon physical inventory allocation and KYC verification.",
    importantNotice:
      "Order placement or online payment authorization does not constitute final binding acceptance. Horologe Royale reserves the absolute discretion to decline, cancel, and refund any order prior to dispatch.",
    content: (
      <>
        <p>
          The vast majority of timepieces curated by Horologe Royale are single-unit, piece-unique vintage or certified pre-owned references. While our digital vault synchronizes with physical salon inventory in real time:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            Submission of an acquisition order, credit authorization, or electronic wire transfer into an escrow account constitutes an <strong>offer to acquire</strong> and does not form a binding contract until our salon directorate conducts final physical inspection and formally issues a written dispatch confirmation.
          </li>
          <li>
            In the rare event of concurrent in-salon allocation, pricing or clerical error, or unfulfilled client KYC requirements, Horologe Royale reserves the full right to cancel the transaction. In such event, 100% of the funds received will be refunded immediately to the originating account without any further liability, penalty, or claim for damages.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "pricing-taxes-kyc",
    number: "03.",
    title: "Pricing, Taxes & High-Value Payment Compliance",
    summary: "Statutory Indian tax regulations, PAN card verification, and payment gateway protocols.",
    importantNotice:
      "All high-value timepiece transactions are subject to mandatory Know Your Customer (KYC) documentation, including valid PAN card details under Indian Income Tax regulations.",
    content: (
      <>
        <p>
          All pricing across our catalog is denominated in <strong>Indian Rupees (INR)</strong> and includes applicable statutory luxury Goods and Services Tax (GST) unless explicitly noted otherwise.
        </p>
        <p>
          Due to high-value anti-money laundering (AML) directives and Reserve Bank of India (RBI) guidelines:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Mandatory PAN Disclosure:</strong> In compliance with Rule 114B of the Indian Income Tax Rules, 1962, clients acquiring timepieces valued at or exceeding statutory reporting thresholds must provide a verified Permanent Account Number (PAN) and government-recognized identity proof prior to shipment dispatch.
          </li>
          <li>
            <strong>Payment Clearances:</strong> Orders processed via Razorpay Smart Collect (Virtual Accounts / RTGS / NEFT / IMPS), credit facilities, or approved net-banking are held in clearance until settlement is irrevocably confirmed by our banking partner. Timepieces will not be released for courier dispatch against pending or disputed transfers.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "condition-and-water-resistance",
    number: "04.",
    title: "Pre-Owned Condition, Water Resistance & Service Disclaimers",
    summary: "Disclosed mechanical ratings and factory water-resistance parameters.",
    importantNotice:
      "Unless explicitly stated in writing with a certified pressure test report, original factory water-resistance depth ratings are not guaranteed on pre-owned or vintage timepieces.",
    content: (
      <>
        <p>
          Every certified pre-owned and vintage timepiece is meticulously described, tested, and photographed. Minor micro-hairlines, desk-diving marks on clasps, or natural dial patina consistent with the era and reference grade are transparently disclosed in high-definition photography.
        </p>
        <div className="bg-[#FAF6F0] p-4 border border-[#5C4529]/20 space-y-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-[#5C4529] block">
            Water-Resistance Notice for Collectors:
          </span>
          <p className="text-[#3E342B]">
            Vintage and pre-owned luxury timepieces feature delicate rubber gaskets, acrylic or sapphire seals, and screw-down crowns that naturally age over time. Unless a timepiece is explicitly accompanied by a contemporary Horologe Royale pressure-chamber certification card issued within 30 days of sale, <strong>we strongly advise collectors not to submerge vintage or pre-owned timepieces in water, saunas, or high-humidity environments.</strong> Water ingress resulting from unsealed crowns, shower steam, or recreational swimming is expressly excluded from all warranties.
          </p>
        </div>
      </>
    ),
  },
  {
    id: "insured-transit-and-risk",
    number: "05.",
    title: "Insured Armored Transit & Transfer of Risk",
    summary: "End-to-end discrete armored courier security and physical handover protocols.",
    content: (
      <>
        <p>
          Horologe Royale orchestrates white-glove, discrete, fully insured armored transit across all serviceable pincodes in India through premier high-value logistics carriers (e.g. Sequel Logistics, BVC Logistics, Blue Dart Apex).
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Underwritten Transit Insurance:</strong> All shipments are fully insured against loss, theft, or catastrophic in-transit vehicular accident until the exact moment of physical delivery.
          </li>
          <li>
            <strong>Transfer of Title &amp; Risk:</strong> Risk of loss or damage transfers definitively to the client upon the physical handover and recorded signature/OTP verification at the designated delivery address.
          </li>
          <li>
            <strong>Security Inspection upon Handover:</strong> The recipient is strictly required to inspect the exterior tamper-evident courier flyer before executing the physical sign-off. If external tampering or box slashing is observed, the recipient must refuse delivery immediately and notify our Concierge Desk.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "liability-and-jurisdiction",
    number: "06.",
    title: "Limitation of Liability & Governing Jurisdiction",
    summary: "Monetary liability ceiling and exclusive judicial forum in Mumbai, Maharashtra.",
    importantNotice:
      "Horologe Royale's maximum aggregate financial liability under any legal theory shall never exceed the actual net amount paid by the client for the specific timepiece. All disputes are subject to the exclusive jurisdiction of courts in Mumbai.",
    content: (
      <>
        <p>
          To the maximum extent permitted under applicable law, <strong>HOROLOGE ROYALE by WATCH CARE</strong>, its proprietors, directors, horologists, and affiliates shall not be liable for any indirect, incidental, punitive, special, or consequential damages, including loss of anticipated investment appreciation, emotional distress, or opportunity costs arising from timepiece transactions.
        </p>
        <p>
          Horologe Royale&apos;s total cumulative liability in connection with any order, whether in contract, tort, warranty, or otherwise, shall be strictly capped at the <strong>actual purchase price paid by the customer</strong> for the specific timepiece giving rise to the claim.
        </p>
        <p>
          These Terms and Conditions, and all transactions executed through Horologe Royale, shall be governed by and construed in accordance with the substantive laws of the Republic of India. Any legal dispute, controversy, or proceeding arising hereunder shall be submitted to the <strong>exclusive jurisdiction of the competent courts of Mumbai, Maharashtra</strong>.
        </p>
      </>
    ),
  },
];

export default function TermsAndConditionsPage() {
  return (
    <LegalDocumentView
      documentRef="HR-GOV-TOS-2026"
      breadcrumbTitle="TERMS & CONDITIONS"
      title="Terms & Conditions"
      subtitle="HOROLOGE ROYALE by WATCH CARE • SALON GOVERNANCE STANDARDS"
      effectiveDate="November 2026"
      jurisdiction="Mumbai, Maharashtra, India"
      clauses={TERMS_CLAUSES}
    />
  );
}
