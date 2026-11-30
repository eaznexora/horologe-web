"use client";

import React, { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Download, Printer, Loader2 } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

interface InvoicePrintTriggerProps {
  orderNumber: string;
  invoiceNumber?: string;
}

export default function InvoicePrintTrigger({
  orderNumber,
  invoiceNumber,
}: InvoicePrintTriggerProps) {
  const searchParams = useSearchParams();
  const shouldDownload = searchParams.get("download") === "true";
  const [isGenerating, setIsGenerating] = useState(false);
  const autoTriggeredRef = useRef(false);

  const handleDownloadPdf = async () => {
    if (isGenerating) return;

    const sheetElement = document.getElementById("horologe-invoice-sheet");
    if (!sheetElement) {
      console.warn("Invoice sheet element not found for PDF export.");
      return;
    }

    try {
      setIsGenerating(true);

      // Ensure images inside sheet are loaded before capturing canvas
      const imgElements = Array.from(sheetElement.querySelectorAll("img"));
      await Promise.all(
        imgElements.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          });
        })
      );

      const canvas = await html2canvas(sheetElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#FFFFFF",
        logging: false,
        scrollX: 0,
        scrollY: 0,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = 210;
      const pageHeight = 297;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = pdfHeight;
      let position = 0;

      pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, pdfHeight, undefined, "FAST");
      heightLeft -= pageHeight;

      while (heightLeft > 5) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, position, pdfWidth, pdfHeight, undefined, "FAST");
        heightLeft -= pageHeight;
      }

      const filename = `Horologe-Royale-Invoice-${invoiceNumber || orderNumber}.pdf`;
      pdf.save(filename);
    } catch (error) {
      console.error("Failed to generate PDF invoice:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (shouldDownload && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      const timer = setTimeout(() => {
        handleDownloadPdf();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [shouldDownload]);

  return (
    <header className="no-print sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#D4C6B3] px-4 sm:px-8 py-3.5 shadow-xs">
      <div className="max-w-[960px] mx-auto flex items-center justify-between gap-4">
        <a
          href="/account?tab=orders"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#5C4529] hover:text-[#2C241E] transition-colors rounded-none"
        >
          <ArrowLeft size={14} />
          <span>Back to Vault Ledger</span>
        </a>

        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#8C7A6B]">
          <span>Tax Invoice Record</span>
          <span>·</span>
          <span className="font-semibold text-[#2C241E] font-['Times_New_Roman',serif]">
            Ref {orderNumber}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            title="Print Physical Copy"
            className="hidden sm:inline-flex items-center gap-1.5 border border-[#5C4529]/40 hover:border-[#5C4529] bg-[#FAF6F0] text-[#5C4529] hover:text-[#2C241E] px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors rounded-none cursor-pointer"
          >
            <Printer size={13} />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition-colors shadow-xs rounded-none cursor-pointer disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 size={14} className="animate-spin text-[#FAF6F0]" />
                <span>GENERATING PDF...</span>
              </>
            ) : (
              <>
                <Download size={14} className="text-[#FAF6F0]" />
                <span>DOWNLOAD INVOICE PDF ↓</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
