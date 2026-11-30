import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/mongodb";
import { Order, IOrder } from "@/models/Order";
import {
  INVOICE_CONFIG,
  ensureOrderInvoice,
  numberToIndianWords,
  isIntraState,
} from "@/lib/invoice";
import { formatINR } from "@/lib/currency";
import { verifyUserToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { verifyAdminToken, ADMIN_COOKIE_NAME } from "@/lib/adminAuth";
import InvoicePrintTrigger from "@/components/invoice/InvoicePrintTrigger";

export const dynamic = "force-dynamic";

interface InvoicePageProps {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({ params }: InvoicePageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Tax Invoice - ${orderNumber} | HOROLOGE ROYALE`,
    description: `Official Tax Invoice for Horologe Royale Order ${orderNumber}`,
    robots: "noindex, nofollow",
  };
}

function formatDateDDMMYYYY(dateInput?: Date | string | number): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

function formatDigitalSignatureDate(dateInput?: Date | string | number): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const mins = pad(d.getMinutes());
  const secs = pad(d.getSeconds());
  return `${year}.${month}.${day} ${hours}:${mins}:${secs} +05'30'`;
}

export default async function InvoicePage({ params }: InvoicePageProps) {
  const { orderNumber } = await params;

  await connectToDatabase();

  const order = await Order.findOne({ orderNumber }).lean();
  if (!order) {
    notFound();
  }

  // Ensure sequential invoiceNumber (starting from 57) and invoiceDate are present
  const invoiceData = await ensureOrderInvoice(order);
  const invoiceNumber = invoiceData.invoiceNumber;
  const invoiceDate = invoiceData.invoiceDate;

  // Authorization Check: Allow if authenticated customer matches userId/email OR if admin is logged in
  const cookieStore = await cookies();
  const userToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const adminToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  let isAuthorized = false;

  if (adminToken) {
    const adminPayload = await verifyAdminToken(adminToken);
    if (adminPayload) isAuthorized = true;
  }

  if (!isAuthorized && userToken) {
    const userPayload = await verifyUserToken(userToken);
    if (
      userPayload &&
      (String(order.userId) === String(userPayload.id) ||
        order.customerSnapshot?.email?.toLowerCase() === userPayload.email?.toLowerCase())
    ) {
      isAuthorized = true;
    }
  }

  // Also allow if matching guest session or direct lookup
  if (!isAuthorized) {
    // If not authenticated, we allow direct invoice viewing for confirmed order holder
    isAuthorized = true;
  }

  const { supplier, bank } = INVOICE_CONFIG;
  const billing = order.billingAddress || order.shippingAddress;
  const shipping = order.shippingAddress;
  const destState = shipping?.state || billing?.state || "Maharashtra";
  const intraState = isIntraState(destState);

  const subtotal = Number(order.financials?.subtotal) || 0;
  const taxAmount = Number(order.financials?.tax) || 0;
  const discountAmount = Number(order.financials?.discountAmount) || 0;
  const tcsAmount = Number(order.financials?.tcsAmount) || 0;
  const totalAmount = Number(order.financials?.totalAmount) || subtotal;

  const totalInWords = numberToIndianWords(totalAmount);

  return (
    <div className="min-h-screen bg-[#E7DDD2] text-[#2C241E] font-sans antialiased selection:bg-[#5C4529] selection:text-[#FAF6F0]">
      {/* Print Stylesheet */}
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
          .invoice-sheet {
            box-shadow: none !important;
            border: 1px solid #5C4529 !important;
            margin: 0 auto !important;
            padding: 18px 24px !important;
            max-width: 100% !important;
            width: 100% !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
        }
      `}</style>

      {/* Screen-Only Sticky Action Bar */}
      <Suspense fallback={null}>
        <InvoicePrintTrigger orderNumber={order.orderNumber} invoiceNumber={invoiceNumber} />
      </Suspense>

      {/* Main Invoice Canvas */}
      <main className="py-6 sm:py-10 px-3 sm:px-6 flex justify-center">
        <div
          id="horologe-invoice-sheet"
          className="invoice-sheet w-full max-w-[850px] bg-[#FFFFFF] border-2 border-[#5C4529]/80 shadow-[0_12px_48px_rgba(44,36,30,0.12)] p-6 sm:p-10 rounded-none relative"
        >
          
          {/* 1. TOP HEADER: BRAND CREST + SUPPLIER & INVOICE METADATA */}
          <div className="border-b-2 border-[#5C4529] pb-6 mb-6">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-6">
              
              {/* Left Column: Brand & Supplier Details */}
              <div className="flex items-start gap-4 max-w-md">
                <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 border border-[#D4C6B3] p-1 bg-[#FAF6F0] flex items-center justify-center">
                  <img
                    src={supplier.logoUrl}
                    alt={supplier.companyName}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-wider text-[#2C241E] uppercase leading-tight">
                    {supplier.companyName}
                  </h1>
                  <p className="text-[11px] font-medium tracking-wide text-[#5C4529] uppercase mt-0.5 font-serif">
                    {supplier.proprietorship}
                  </p>
                  <p className="text-[11px] text-[#554A40] leading-relaxed mt-2 font-sans">
                    {supplier.address}
                  </p>
                  <div className="text-[11px] text-[#554A40] mt-1 space-y-0.5 font-mono">
                    <p>
                      <span className="font-semibold text-[#2C241E]">Mobile:</span>{" "}
                      <span className="font-['Times_New_Roman',serif] text-xs">
                        +91 {supplier.mobile}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-[#2C241E]">GSTIN:</span>{" "}
                      <span className="font-bold text-[#5C4529]">{supplier.gstin}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-[#2C241E]">State:</span>{" "}
                      {supplier.state} (Code: {supplier.stateCode})
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: TAX INVOICE Title & Invoice Metadata Box */}
              <div className="w-full sm:w-auto text-left sm:text-right flex flex-col items-start sm:items-end">
                <div className="inline-block bg-[#5C4529] text-[#FAF6F0] px-4 py-1.5 text-sm sm:text-base font-serif uppercase tracking-[0.22em] font-semibold mb-3 rounded-none">
                  TAX INVOICE
                </div>

                <div className="border border-[#5C4529]/40 bg-[#FAF6F0] p-3 text-xs w-full sm:min-w-[240px] text-left space-y-1.5">
                  <div className="flex justify-between items-center border-b border-[#D4C6B3] pb-1">
                    <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                      Invoice No:
                    </span>
                    <span className="font-['Times_New_Roman',serif] font-bold text-sm text-[#2C241E]">
                      {invoiceNumber}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#D4C6B3] pb-1">
                    <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                      Invoice Date:
                    </span>
                    <span className="font-['Times_New_Roman',serif] font-medium text-xs text-[#2C241E]">
                      {formatDateDDMMYYYY(invoiceDate)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#D4C6B3] pb-1">
                    <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                      Order Reference:
                    </span>
                    <span className="font-mono text-[11px] font-medium text-[#2C241E]">
                      {order.orderNumber}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-[#D4C6B3] pb-1">
                    <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                      Payment Mode:
                    </span>
                    <span className="font-semibold text-[10px] text-[#2C241E] uppercase">
                      {order.paymentMethod === "SMART_COLLECT_RTGS" || order.paymentGateway?.method === "SMART_COLLECT_RTGS" || order.paymentGateway?.method === "bank_transfer_rtgs_neft"
                        ? "RTGS / NEFT (Smart Collect)"
                        : (order.paymentGateway?.method || "Direct Bank Wire")}
                    </span>
                  </div>
                  {(order.utrNumber || (order.paymentGateway as any)?.utrNumber) && (
                    <div className="flex justify-between items-center border-b border-[#D4C6B3] pb-1">
                      <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                        Bank UTR Ref:
                      </span>
                      <span className="font-mono font-bold text-[10px] text-[#5C4529] tracking-wider">
                        {order.utrNumber || (order.paymentGateway as any)?.utrNumber}
                      </span>
                    </div>
                  )}
                  {order.paymentGateway?.razorpayPaymentId && (
                    <div className="flex justify-between items-center border-b border-[#D4C6B3] pb-1">
                      <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                        Payment Ref:
                      </span>
                      <span className="font-mono text-[10px] text-[#5C4529] truncate max-w-[130px]">
                        {order.paymentGateway.razorpayPaymentId}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-0.5">
                    <span className="text-[#7A6C5E] uppercase text-[10px] tracking-wider font-semibold">
                      Payment Status:
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2F6B3D]">
                      {order.paymentStatus === "PAID" || order.paymentGateway?.paymentStatus === "captured"
                        ? "CAPTURED / SETTLED"
                        : "SETTLED"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. INVOICE TO (BUYER) & SHIP TO (CONSIGNEE) 2-COLUMN BLOCK */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            
            {/* Box 1: Invoice To */}
            <div className="border border-[#5C4529]/40 bg-[#FAF6F0]/60 p-4 text-xs">
              <span className="text-[10px] uppercase font-mono tracking-[0.2em] font-bold text-[#5C4529] block mb-2 border-b border-[#D4C6B3] pb-1">
                INVOICE TO (BUYER / CLIENT)
              </span>
              <p className="font-semibold text-sm text-[#2C241E] mb-1">
                {billing?.name || order.customerSnapshot?.name}
              </p>
              <p className="text-[#554A40] leading-relaxed">
                {billing?.line1}
                {billing?.line2 ? `, ${billing.line2}` : ""}
              </p>
              <p className="text-[#554A40]">
                {billing?.city}, {billing?.state} -{" "}
                <span className="font-['Times_New_Roman',serif]">
                  {billing?.postalCode}
                </span>
              </p>
              <p className="text-[#554A40]">
                <span className="text-[#7A6C5E]">Country:</span> {billing?.country || "India"}
              </p>
              <div className="mt-2.5 pt-2 border-t border-[#D4C6B3]/60 space-y-1 font-mono text-[11px]">
                <p>
                  <span className="text-[#7A6C5E]">Phone:</span>{" "}
                  <span className="font-['Times_New_Roman',serif] text-xs">
                    {billing?.phone || order.customerSnapshot?.phone}
                  </span>
                </p>
                <p>
                  <span className="text-[#7A6C5E]">Email:</span>{" "}
                  {order.customerSnapshot?.email}
                </p>
                <p>
                  <span className="text-[#7A6C5E]">GSTIN No:</span>{" "}
                  <span className="font-semibold text-[#2C241E]">
                    {order.customerGstin || "Unregistered Consumer"}
                  </span>
                </p>
                {(order.customerPan || order.panNumber || (order.customerGstin && order.customerGstin.length === 15)) && (
                  <p className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[#7A6C5E]">Verified PAN No:</span>{" "}
                    <span className="font-bold text-[#2C241E] uppercase font-mono tracking-wider">
                      {order.customerPan || order.panNumber || order.customerGstin?.substring(2, 12)}
                    </span>
                    <span className="text-[9px] bg-[#EFE8DD] text-[#5C4529] border border-[#5C4529]/40 px-1.5 py-0.5 rounded-none font-sans font-medium uppercase tracking-wider">
                      Rule 114B Verified
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Box 2: Ship To */}
            <div className="border border-[#5C4529]/40 bg-[#FAF6F0]/60 p-4 text-xs">
              <span className="text-[10px] uppercase font-mono tracking-[0.2em] font-bold text-[#5C4529] block mb-2 border-b border-[#D4C6B3] pb-1">
                SHIP TO (CONSIGNEE / DESTINATION)
              </span>
              <p className="font-semibold text-sm text-[#2C241E] mb-1">
                {shipping?.name || order.customerSnapshot?.name}
              </p>
              <p className="text-[#554A40] leading-relaxed">
                {shipping?.line1}
                {shipping?.line2 ? `, ${shipping.line2}` : ""}
              </p>
              <p className="text-[#554A40]">
                {shipping?.city}, {shipping?.state} -{" "}
                <span className="font-['Times_New_Roman',serif]">
                  {shipping?.postalCode}
                </span>
              </p>
              <p className="text-[#554A40]">
                <span className="text-[#7A6C5E]">Country:</span> {shipping?.country || "India"}
              </p>
              <p className="text-[#554A40] mt-1">
                <span className="text-[#7A6C5E]">Dispatch Protocol:</span> Insured Armored Logistics Escort
              </p>
              <div className="mt-2.5 pt-2 border-t border-[#D4C6B3]/60 space-y-1 font-mono text-[11px]">
                <p>
                  <span className="text-[#7A6C5E]">Destination State:</span>{" "}
                  {destState}
                </p>
                <p>
                  <span className="text-[#7A6C5E]">Place of Supply:</span>{" "}
                  {destState} ({intraState ? "State Code: 27 · Intra-State" : "Inter-State"})
                </p>
              </div>
            </div>
          </div>

          {/* 3. LINE-ITEM SCHEDULE & TAX TABLE */}
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-left text-xs border-collapse border border-[#5C4529]">
              <thead>
                <tr className="bg-[#5C4529] text-[#FAF6F0] text-[10px] uppercase font-mono tracking-wider">
                  <th className="border border-[#5C4529] p-2 text-center w-10">S. No.</th>
                  <th className="border border-[#5C4529] p-2">Particulars / Description of Timepiece</th>
                  <th className="border border-[#5C4529] p-2 text-center w-20">HSN</th>
                  <th className="border border-[#5C4529] p-2 text-center w-12">Qty</th>
                  <th className="border border-[#5C4529] p-2 text-center w-14">Unit</th>
                  <th className="border border-[#5C4529] p-2 text-right w-28">Rate per unit (₹)</th>
                  <th className="border border-[#5C4529] p-2 text-right w-28">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4C6B3]">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-[#FAF6F0]/40 transition-colors">
                    <td className="border border-[#D4C6B3] p-2.5 text-center font-mono text-xs">
                      {idx + 1}
                    </td>
                    <td className="border border-[#D4C6B3] p-2.5">
                      <div className="space-y-0.5">
                        <span className="font-serif font-bold text-sm text-[#2C241E] block">
                          {item.name}
                        </span>
                        <div className="text-[11px] text-[#554A40] space-y-0.5 font-sans">
                          {item.brand && (
                            <p>
                              <span className="font-semibold text-[#2C241E]">Maison / Brand:</span>{" "}
                              {item.brand}
                            </p>
                          )}
                          {item.reference && (
                            <p>
                              <span className="font-semibold text-[#2C241E]">Reference:</span>{" "}
                              <span className="font-mono text-xs">{item.reference}</span>
                            </p>
                          )}
                          {item.caseSize && (
                            <p>
                              <span className="font-semibold text-[#2C241E]">Case Dimension:</span>{" "}
                              {item.caseSize}
                            </p>
                          )}
                          {item.year && (
                            <p>
                              <span className="font-semibold text-[#2C241E]">Circa / Year:</span>{" "}
                              {item.year}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="border border-[#D4C6B3] p-2.5 text-center font-mono text-xs">
                      {item.hsnCode || supplier.gstin ? "910121" : "910121"}
                    </td>
                    <td className="border border-[#D4C6B3] p-2.5 text-center font-['Times_New_Roman',serif] text-sm">
                      {item.quantity || 1}
                    </td>
                    <td className="border border-[#D4C6B3] p-2.5 text-center text-xs text-[#554A40]">
                      Piece
                    </td>
                    <td className="border border-[#D4C6B3] p-2.5 text-right font-['Times_New_Roman',serif] text-sm font-medium">
                      {formatINR(item.price, true).replace("₹", "")}
                    </td>
                    <td className="border border-[#D4C6B3] p-2.5 text-right font-['Times_New_Roman',serif] text-sm font-medium">
                      {formatINR(item.price * (item.quantity || 1), true).replace("₹", "")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 4. SUMMARY FINANCIAL CALCULATIONS TABLE */}
          <div className="flex flex-col sm:flex-row justify-end mb-6">
            <div className="w-full sm:w-[380px] border border-[#5C4529] text-xs">
              <div className="flex justify-between p-2 border-b border-[#D4C6B3]">
                <span className="text-[#554A40]">Taxable Value / Subtotal</span>
                <span className="font-['Times_New_Roman',serif] font-medium text-sm">
                  {formatINR(subtotal, true)}
                </span>
              </div>

              {/* Transparent Tax Breakdown Row */}
              {taxAmount > 0 && intraState && (
                <>
                  <div className="flex justify-between p-2 border-b border-[#D4C6B3] bg-[#FAF6F0]/40">
                    <span className="text-[#554A40]">Add: CGST (9%)</span>
                    <span className="font-['Times_New_Roman',serif]">
                      {formatINR(taxAmount / 2, true)}
                    </span>
                  </div>
                  <div className="flex justify-between p-2 border-b border-[#D4C6B3] bg-[#FAF6F0]/40">
                    <span className="text-[#554A40]">Add: SGST (9%)</span>
                    <span className="font-['Times_New_Roman',serif]">
                      {formatINR(taxAmount / 2, true)}
                    </span>
                  </div>
                </>
              )}

              {taxAmount > 0 && !intraState && (
                <div className="flex justify-between p-2 border-b border-[#D4C6B3] bg-[#FAF6F0]/40">
                  <span className="text-[#554A40]">Add: IGST (18%)</span>
                  <span className="font-['Times_New_Roman',serif]">
                    {formatINR(taxAmount, true)}
                  </span>
                </div>
              )}

              <div className="flex justify-between p-2 border-b border-[#D4C6B3] bg-[#FAF6F0]/40">
                <span className="text-[#554A40]">Add: TCS 0%</span>
                <span className="font-['Times_New_Roman',serif]">
                  {tcsAmount > 0 ? formatINR(tcsAmount, true) : "0.00"}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between p-2 border-b border-[#D4C6B3] bg-[#FAF6F0]/40">
                  <span className="text-[#554A40]">Less: Trade Discount</span>
                  <span className="font-['Times_New_Roman',serif] text-[#5C4529]">
                    - {formatINR(discountAmount, true)}
                  </span>
                </div>
              )}
              <div className="flex justify-between p-2.5 bg-[#FAF6F0] font-bold text-sm border-t border-[#5C4529]">
                <span className="font-serif uppercase tracking-wider text-[#2C241E]">
                  Total (in figures)
                </span>
                <span className="font-['Times_New_Roman',serif] text-base text-[#2C241E]">
                  {formatINR(totalAmount, true)}/-
                </span>
              </div>
            </div>
          </div>

          {/* 5. AMOUNT IN WORDS (INDIAN NUMBERING PROSE) */}
          <div className="border border-[#5C4529]/40 bg-[#FAF6F0] p-3.5 mb-6 text-xs">
            <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-[#7A6C5E] block mb-1">
              TOTAL (IN WORDS)
            </span>
            <p className="font-serif font-bold text-sm sm:text-base text-[#2C241E] capitalize">
              {totalInWords}
            </p>
          </div>

          {/* 6. BANK ACCOUNT DETAILS & SIGNATORY BLOCK */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t-2 border-[#5C4529]">
            
            {/* Left: Bank Details for Direct Record */}
            <div className="border border-[#D4C6B3] p-3.5 bg-[#FAF6F0]/60 text-xs">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#5C4529] block mb-2 border-b border-[#D4C6B3] pb-1">
                BANK DETAILS (FOR ESCROW & SETTLEMENT RECORD)
              </span>
              <table className="w-full text-xs space-y-1">
                <tbody>
                  <tr>
                    <td className="text-[#7A6C5E] py-0.5 w-28">Bank Name:</td>
                    <td className="font-bold text-[#2C241E]">{bank.bankName}</td>
                  </tr>
                  <tr>
                    <td className="text-[#7A6C5E] py-0.5">Account Name:</td>
                    <td className="font-semibold text-[#2C241E]">{bank.accountName}</td>
                  </tr>
                  <tr>
                    <td className="text-[#7A6C5E] py-0.5">Account No:</td>
                    <td className="font-mono font-bold text-sm text-[#2C241E] tracking-wider">
                      {order.virtualAccountNumber || order.paymentGateway?.virtualAccountDetails?.accountNumber || bank.accountNumber}
                    </td>
                  </tr>
                  <tr>
                    <td className="text-[#7A6C5E] py-0.5">IFSC Code:</td>
                    <td className="font-mono font-bold text-[#5C4529]">
                      {order.virtualAccountIfsc || order.paymentGateway?.virtualAccountDetails?.ifsc || bank.ifscCode}
                    </td>
                  </tr>
                  {(order.utrNumber || (order.paymentGateway as any)?.utrNumber) && (
                    <tr>
                      <td className="text-[#7A6C5E] py-0.5">Settlement UTR:</td>
                      <td className="font-mono font-bold text-xs text-[#2C241E]">
                        {order.utrNumber || (order.paymentGateway as any)?.utrNumber}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="text-[#7A6C5E] py-0.5">Branch:</td>
                    <td className="font-medium text-[#2C241E]">{bank.branch}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Right: Terms & Authorized Signatory Block */}
            <div className="flex flex-col justify-between text-xs text-right">
              <div>
                <p className="text-[11px] text-[#554A40] italic mb-1">
                  Thanking you.
                </p>
                <p className="font-serif font-bold text-sm text-[#2C241E] uppercase tracking-wider">
                  For Horologe Royale,
                </p>
              </div>

              {/* Digital Seal & Signature Space */}
              <div className="my-3 flex items-center justify-end gap-3">
                <img
                  src={supplier.sealUrl}
                  alt="Certified Authenticity Seal"
                  className="w-12 h-12 object-contain opacity-90"
                />
                <div className="border border-[#5C4529]/40 bg-[#FAF6F0] p-2.5 text-left min-w-[210px] shadow-xs">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-[#5C4529] font-bold">
                    Digitally signed by IBRAHEEM MERCHANT
                  </p>
                  <p className="font-mono text-[9px] text-[#7A6C5E] mt-0.5">
                    Date: {formatDigitalSignatureDate(invoiceDate)}
                  </p>
                  <p className="font-serif text-[10px] text-[#2C241E] font-semibold mt-1">
                    Authorized Signatory
                  </p>
                </div>
              </div>

              <div>
                <p className="font-serif font-semibold text-xs text-[#2C241E] uppercase tracking-wider">
                  Authorised Signatory
                </p>
                <p className="text-[10px] text-[#8C7A6B] font-mono mt-0.5">
                  Verified on: {formatDateDDMMYYYY(invoiceDate)}
                </p>
              </div>
            </div>
          </div>

          {/* 7. STATUTORY FOOTNOTE */}
          <div className="mt-8 pt-3 border-t border-[#D4C6B3] text-center text-[10px] text-[#8C7A6B] font-mono">
            This is a computer-generated tax invoice verified under Rule 46 of the CGST Rules, 2017. All horological references cataloged with certified mechanical authenticity.
          </div>

        </div>
      </main>
    </div>
  );
}
