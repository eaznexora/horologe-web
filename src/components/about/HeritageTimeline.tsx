"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { MaisonChapter } from "@/data/aboutContent";

const LUXURY_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1.0];

interface HeritageTimelineProps {
  chapters: MaisonChapter[];
}

/**
 * 21st.dev-adapted Scroll-Linked Heritage Timeline
 * Features a bronze progress beam that draws smoothly down the track on scroll,
 * with Times New Roman milestone years and sharp editorial chapter cards.
 */
export function HeritageTimeline({ chapters }: HeritageTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const updateHeight = () => {
      if (trackRef.current) {
        const rect = trackRef.current.getBoundingClientRect();
        setHeight(rect.height);
      }
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 20%", "end 60%"],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.08], [0, 1]);

  return (
    <div ref={containerRef} className="w-full relative">
      {/* Timeline Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-14 sm:mb-20">
        <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.22em] text-[#9D7E50] font-semibold">
          <span>CHRONOLOGICAL HERITAGE</span>
          <span>&bull;</span>
          <span className="font-['Times_New_Roman',serif]">EST. 1998</span>
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#1C1A17] tracking-tight uppercase break-words">
          A LEGACY OF DISTINCTION
        </h2>
        <p className="text-xs sm:text-sm text-[#6C5E52] leading-relaxed font-sans max-w-lg mx-auto">
          From an appointment-only collector vault in Mumbai to India’s premier destination for authenticated Swiss horology.
        </p>
      </div>

      {/* Vertical Milestone Track with Scroll Beam Follow */}
      <div ref={trackRef} className="relative max-w-5xl mx-auto pb-12 sm:pb-16">
        {/* Background Neutral Hairline Track */}
        <div className="absolute left-4 sm:left-6 md:left-[190px] top-4 bottom-8 w-[1.5px] bg-[#DFCFC0]" />

        {/* Dynamic Bronze Scroll Progress Beam */}
        <div
          style={{ height: height ? `${height}px` : "100%" }}
          className="absolute left-4 sm:left-6 md:left-[190px] top-4 overflow-hidden w-[2px] pointer-events-none"
        >
          <motion.div
            style={{
              height: heightTransform,
              opacity: opacityTransform,
            }}
            className="w-full bg-gradient-to-b from-[#5C4529] via-[#9D7E50] to-[#5C4529] rounded-none shadow-[0_0_8px_rgba(92,69,41,0.3)]"
          />
        </div>

        {/* Milestone Chapter Entries */}
        <div className="space-y-12 sm:space-y-16">
          {chapters.map((ch, idx) => (
            <motion.div
              key={ch.index}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.08, ease: LUXURY_EASE }}
              className="relative flex flex-col md:flex-row md:items-start gap-4 md:gap-10 pl-12 sm:pl-16 md:pl-0"
            >
              {/* Left Column (Desktop): Milestone Year & Chapter Badge */}
              <div className="md:w-[190px] md:pr-10 md:text-right shrink-0 flex md:flex-col items-center md:items-end justify-between md:justify-start gap-1">
                <span className="font-['Times_New_Roman',serif] text-3xl sm:text-4xl text-[#5C4529] font-normal tracking-tight">
                  {ch.year}
                </span>
                <span className="font-['Times_New_Roman',serif] text-[11px] sm:text-xs tracking-[0.2em] text-[#9D7E50] uppercase font-semibold">
                  CHAPTER {ch.index}
                </span>
              </div>

              {/* Node Marker Box on the Track Axis */}
              <div className="absolute left-[7px] sm:left-[15px] md:left-[182px] top-1.5 w-[18px] h-[18px] bg-[#FAF6F0] border border-[#5C4529] rounded-none z-20 flex items-center justify-center shadow-xs">
                <div className="w-[6px] h-[6px] bg-[#5C4529] rounded-none" />
              </div>

              {/* Right Column: Editorial Card */}
              <div className="flex-1 w-full">
                <div className="bg-[#EFE8DD] border border-[#DFCFC0] hover:border-[#5C4529]/70 rounded-none p-6 sm:p-8 transition-colors duration-300 group">
                  {ch.tagline && (
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-[#7A6C5E] font-medium block mb-2 font-mono">
                      {ch.tagline}
                    </span>
                  )}

                  <h3 className="font-serif text-xl sm:text-2xl text-[#1C1A17] uppercase tracking-tight mb-3 break-words group-hover:text-[#5C4529] transition-colors">
                    {ch.title}
                  </h3>

                  <p className="text-sm sm:text-[15px] text-[#4A3E34] leading-[1.75] font-sans break-words">
                    {ch.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HeritageTimeline;

