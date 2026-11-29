"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MaisonPillar } from "@/data/aboutContent";
import { Check } from "lucide-react";

const LUXURY_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1.0];

interface PillarsShowcaseProps {
  pillars: MaisonPillar[];
}

/**
 * 21st.dev-adapted Interactive Craftsmanship Pillars Showcase
 * Sharp rounded-none #EFE8DD cells with #5C4529/20 hairlines,
 * bronze Times New Roman index numerals, and interactive protocol expansion.
 */
export function PillarsShowcase({ pillars }: PillarsShowcaseProps) {
  // Track open state per card (allows multiple or accordion toggle)
  const [expandedIndices, setExpandedIndices] = useState<Record<string, boolean>>({
    "01": true, // First pillar open by default for immediate context
  });

  const togglePillar = (index: string) => {
    setExpandedIndices((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <div className="w-full space-y-10">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5">
        <span className="text-xs uppercase tracking-[0.22em] text-[#9D7E50] font-semibold block">
          HAUTE HORLOGERIE PROTOCOLS
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#1C1A17] tracking-tight uppercase break-words">
          THE FOUR PILLARS OF AUTHENTICATION & CRAFT
        </h2>
        <p className="text-xs sm:text-sm text-[#6C5E52] leading-relaxed font-sans max-w-lg mx-auto">
          Every timepiece authenticated and placed by Horologe Royale is governed by four uncompromising institutional standards.
        </p>
      </div>

      {/* 2x2 Interactive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {pillars.map((pillar, idx) => {
          const isExpanded = Boolean(expandedIndices[pillar.index]);

          return (
            <motion.div
              key={pillar.index}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: LUXURY_EASE }}
              className={`bg-[#EFE8DD] border rounded-none p-7 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                isExpanded
                  ? "border-[#5C4529] shadow-[0_12px_32px_rgba(44,36,30,0.08)]"
                  : "border-[#5C4529]/20 hover:border-[#5C4529]/60 hover:shadow-xs"
              }`}
            >
              <div>
                {/* Top Header: Bronze Index & Metric Tag */}
                <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-4 mb-5">
                  <span className="font-['Times_New_Roman',serif] text-3xl sm:text-4xl text-[#5C4529] font-normal">
                    {pillar.index}
                  </span>
                  <span className="font-['Times_New_Roman',serif] text-[11px] sm:text-xs uppercase tracking-widest text-[#9D7E50] font-semibold">
                    {pillar.metric}
                  </span>
                </div>

                {/* Pillar Title */}
                <h3 className="font-serif text-xl sm:text-2xl text-[#1C1A17] uppercase tracking-tight mb-3 break-words">
                  {pillar.title}
                </h3>

                {/* Primary Description */}
                <p className="text-sm text-[#4A3E34] leading-relaxed font-sans break-words mb-5">
                  {pillar.description}
                </p>

                {/* Collapsible Inspection Checkpoints (21st.dev Accordion/Drawer pattern) */}
                <AnimatePresence initial={false}>
                  {isExpanded && pillar.checkpoints && (
                    <motion.div
                      key={`checkpoints-${pillar.index}`}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35, ease: LUXURY_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 border-t border-[#DFCFC0]/60 space-y-2.5 mb-5 bg-[#FAF6F0]/60 p-4 rounded-none">
                        <span className="text-[10px] uppercase tracking-[0.24em] text-[#7A6C5E] font-medium block mb-2 font-mono">
                          MANDATORY PROTOCOL CRITERIA
                        </span>
                        {pillar.checkpoints.map((cp, cIdx) => (
                          <div key={cIdx} className="flex items-start gap-2.5 text-xs text-[#2C241E]">
                            <span className="w-4 h-4 rounded-none bg-[#5C4529]/10 text-[#5C4529] flex items-center justify-center shrink-0 mt-0.5">
                              <Check size={11} strokeWidth={2.5} />
                            </span>
                            <span className="leading-snug">{cp}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Interactive Toggle Action */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => togglePillar(pillar.index)}
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-[#5C4529] hover:text-[#2C241E] transition-colors cursor-pointer select-none group"
                >
                  <span>{isExpanded ? "Collapse Protocol" : "Inspect Protocol Checkpoints"}</span>
                  <span className="font-mono text-sm leading-none transition-transform duration-200 group-hover:translate-x-0.5">
                    {isExpanded ? "−" : "+"}
                  </span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default PillarsShowcase;

