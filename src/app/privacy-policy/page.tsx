import type { Metadata } from "next";
import LegalDocumentView, { LegalClause } from "@/components/LegalDocumentView";

export const metadata: Metadata = {
  title: "Privacy Policy | HOROLOGE ROYALE",
  description:
    "Review the official Privacy Policy and data protection standards of Horologe Royale by Watch Care (Mumbai, Maharashtra).",
};

const PRIVACY_CLAUSES: LegalClause[] = [
  {
    id: "information-collected",
    number: "01.",
    title: "Information Collected & Collector Snapshots",
    summary: "Personal, transactional, logistical, and statutory KYC data points.",
    importantNotice:
      "We collect strictly necessary identity, logistical, and statutory compliance information required to execute insured high-value horological acquisitions.",
    content: (
      <>
        <p>
          At <strong>HOROLOGE ROYALE by WATCH CARE</strong>, we treat collector privacy with the highest level of confidentiality. In the course of facilitating private acquisitions, bespoke sourcing inquiries, and insured armored deliveries, we collect the following categories of data:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Collector Identity &amp; Contact:</strong> Full legal name, verified email address, telephone number, and communication preferences.
          </li>
          <li>
            <strong>Logistical &amp; Delivery Destination:</strong> Armored courier delivery address, postal pin code, and designated recipient contact details.
          </li>
          <li>
            <strong>Acquisition &amp; Order History:</strong> Timepiece reference numbers, serial provenance logs, invoice ledger entries, and payment status snapshots.
          </li>
          <li>
            <strong>Regulatory KYC Documentation:</strong> Permanent Account Number (PAN) details and government identity documentation required under Indian Income Tax regulations for high-value transactions.
          </li>
          <li>
            <strong>Private Concierge Records:</strong> Archival sourcing requests, watch wishlist selections, and client communication logs with our concierge advisory team.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "purpose-and-lawful-use",
    number: "02.",
    title: "Purpose & Lawful Basis of Processing",
    summary: "Order execution, armored transit underwriting, fraud prevention, and regulatory compliance.",
    content: (
      <>
        <p>
          Collector information is processed exclusively for legitimate, defined horological operations:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Order Execution &amp; Provenance Archiving:</strong> Fulfilling reservation agreements, issuing official authenticity certificates, and maintaining archival records.
          </li>
          <li>
            <strong>Insured High-Value Armored Logistics:</strong> Sharing verified consignee details with licensed armored transport underwriters to ensure full transit coverage.
          </li>
          <li>
            <strong>Statutory Tax &amp; Regulatory Compliance:</strong> Filing statutory GST returns, compliance reporting with Indian financial authorities, and maintaining anti-money laundering (AML) audit trails.
          </li>
          <li>
            <strong>Fraud Prevention &amp; Account Protection:</strong> Safeguarding against credit fraud, chargeback abuse, and unauthorized access to client vault accounts.
          </li>
          <li>
            <strong>Private Concierge Communications:</strong> Providing real-time dispatch tracking, post-acquisition service advice, and curated notifications on rare piece-unique acquisitions (with explicit client consent).
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "third-party-processors",
    number: "03.",
    title: "Third-Party Payment Gateways & Logistics Infrastructure",
    summary: "PCI-DSS Level 1 certified payment handling via Razorpay and armored courier partners.",
    importantNotice:
      "Horologe Royale never stores, captures, or logs raw credit card numbers or CVV codes. All electronic payment transactions are encrypted and processed by PCI-DSS certified gateways.",
    content: (
      <>
        <p>
          To maintain bank-grade security standards, Horologe Royale integrates with trusted financial and logistics partners:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Payment Gateway (Razorpay):</strong> Online credit transactions, net-banking, and Smart Collect Virtual Accounts (RTGS/NEFT/IMPS) are processed directly through <em>Razorpay Software Private Limited</em>, a certified PCI-DSS Level 1 service provider. Horologe Royale only receives tokenized payment IDs and settlement confirmations.
          </li>
          <li>
            <strong>Armored Logistics Partners:</strong> Destination details are transmitted through discrete, encrypted API channels to specialized high-value carriers (such as Sequel Logistics, BVC Logistics, and Blue Dart Apex).
          </li>
          <li>
            <strong>Infrastructure Outage Disclaimer:</strong> While we partner strictly with tier-one providers, Horologe Royale is not liable for operational downtime, gateway routing latency, or server failures originating on third-party banking networks.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "data-security-and-rights",
    number: "04.",
    title: "Data Security, Retention Protocols & Collector Rights",
    summary: "End-to-end encryption, strict role-based access, and data rights under Indian law.",
    importantNotice:
      "Collectors may inspect, update, or request erasure of personal data by contacting info@horologe.com, subject to mandatory statutory tax and accounting retention requirements.",
    content: (
      <>
        <p>
          We employ robust technical and organizational safeguards to protect your personal information:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#3E342B]">
          <li>
            <strong>Encryption Protocols:</strong> All digital communications and database exchanges are encrypted in transit via Transport Layer Security (TLS 1.3) and encrypted at rest utilizing AES-256 standard encryption.
          </li>
          <li>
            <strong>Strict Role-Based Access Controls (RBAC):</strong> Access to client records, order ledgers, and KYC files is restricted strictly to authorized concierge directors and senior compliance administrators through multi-factor authentication.
          </li>
          <li>
            <strong>Retention Schedules:</strong> In accordance with Indian commercial, tax, and company laws, transaction records, tax invoices, and KYC archives are retained for a statutory minimum of 8 years following financial year closure.
          </li>
          <li>
            <strong>Collector Rights &amp; Inquiries:</strong> You have the right to request access to your personal data, seek rectification of inaccurate information, or request account closure. Inquiries may be directed to our Data Protection Officer at <a href="mailto:info@horologe.com" className="text-[#5C4529] underline font-medium">info@horologe.com</a>.
          </li>
        </ul>
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentView
      documentRef="HR-GOV-PRIV-2026"
      breadcrumbTitle="PRIVACY POLICY"
      title="Privacy Policy"
      subtitle="HOROLOGE ROYALE by WATCH CARE • BOUTIQUE GOVERNANCE STANDARDS"
      effectiveDate="November 2026"
      jurisdiction="Mumbai, Maharashtra, India"
      clauses={PRIVACY_CLAUSES}
    />
  );
}
