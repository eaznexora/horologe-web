"use client";

import React, { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

interface DownloadDossierButtonProps {
  dossierRef: string;
  collectorName: string;
  commissionDate: string;
  statusLabel: string;
  specRows: Array<{ label: string; value: string }>;
  notes?: string;
}

export default function DownloadDossierButton({
  dossierRef,
  collectorName,
  commissionDate,
  statusLabel,
  specRows,
  notes,
}: DownloadDossierButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const saveTextFallbackPdf = (filename: string) => {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    let y = 22;
    pdf.setFont("times", "bold");
    pdf.setFontSize(18);
    pdf.setTextColor(44, 36, 30);
    pdf.text("HOROLOGE ROYALE by WATCH CARE", 18, y);
    y += 7;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(92, 69, 41);
    pdf.text(`BESPOKE SOURCING DOSSIER  •  REF: ${dossierRef}`, 18, y);
    y += 6;
    pdf.setDrawColor(92, 69, 41);
    pdf.line(18, y, 192, y);
    y += 9;

    pdf.setFontSize(10);
    pdf.setTextColor(44, 36, 30);
    pdf.text(`Commissioned For: ${collectorName}`, 18, y);
    y += 6;
    pdf.text(`Commission Date: ${commissionDate}  |  Status: ${statusLabel}`, 18, y);
    y += 10;

    pdf.setFont("times", "bold");
    pdf.setFontSize(12);
    pdf.text("Commissioned Watch Specifications", 18, y);
    y += 7;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    for (const row of specRows) {
      if (y > 265) {
        pdf.addPage();
        y = 20;
      }
      pdf.setTextColor(122, 108, 94);
      pdf.text(`${row.label}:`, 18, y);
      pdf.setTextColor(44, 36, 30);
      pdf.text(String(row.value || "—"), 72, y);
      y += 7;
    }

    if (notes) {
      y += 4;
      pdf.setTextColor(92, 69, 41);
      pdf.text("Collector Notes:", 18, y);
      y += 6;
      pdf.setTextColor(44, 36, 30);
      const wrapped = pdf.splitTextToSize(notes, 170);
      pdf.text(wrapped, 18, y);
    }

    pdf.save(filename);
  };

  const handleDownloadPdf = async () => {
    if (isGenerating) return;
    const filename = `Horologe-Royale-Dossier-${dossierRef}.pdf`;
    const sheetElement = document.getElementById("horologe-dossier-sheet");

    if (!sheetElement) {
      saveTextFallbackPdf(filename);
      return;
    }

    try {
      setIsGenerating(true);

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
        backgroundColor: "#FAF6F0",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        ignoreElements: (el) => el.hasAttribute("data-pdf-ignore"),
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

      pdf.addImage(
        imgData,
        "JPEG",
        0,
        position,
        pdfWidth,
        pdfHeight,
        undefined,
        "FAST"
      );
      heightLeft -= pageHeight;

      while (heightLeft > 5) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(
          imgData,
          "JPEG",
          0,
          position,
          pdfWidth,
          pdfHeight,
          undefined,
          "FAST"
        );
        heightLeft -= pageHeight;
      }

      pdf.save(filename);
    } catch (error) {
      console.error("Failed to generate Dossier PDF canvas, using fallback:", error);
      saveTextFallbackPdf(filename);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownloadPdf}
      disabled={isGenerating}
      className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] text-xs uppercase tracking-[0.18em] font-semibold rounded-none transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
    >
      {isGenerating ? (
        <>
          <Loader2 size={14} className="animate-spin" />
          <span>Generating PDF...</span>
        </>
      ) : (
        <>
          <Download size={14} />
          <span>Download Dossier PDF</span>
        </>
      )}
    </button>
  );
}
