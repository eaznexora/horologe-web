"use client";

import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

const LUXURY_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1.0];

export interface TextRevealProps {
  children: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "blockquote" | "span" | "div";
  className?: string;
  delay?: number;
  staggerDuration?: number;
}

/**
 * 21st.dev-inspired kinetic word-by-word editorial text reveal
 * Adapted with Horologe Royale restrained luxury easing & zero-red styling.
 */
export function TextReveal({
  children,
  as = "p",
  className,
  delay = 0.08,
  staggerDuration = 0.028,
}: TextRevealProps) {
  const containerRef = useRef<HTMLElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.2 });

  const words = children.split(/\s+/).filter(Boolean);
  const MotionTag = motion[as] as typeof motion.p;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: delay,
        staggerChildren: staggerDuration,
      },
    },
  };

  const wordVariants = {
    hidden: {
      opacity: 0,
      y: 6,
      filter: "blur(4px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: {
        duration: 0.45,
        ease: LUXURY_EASE,
      },
    },
  };

  return (
    <MotionTag
      ref={containerRef as any}
      variants={containerVariants}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      className={cn("inline-block", className)}
    >
      <span className="sr-only">{children}</span>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block whitespace-nowrap mr-[0.26em]">
          <motion.span
            aria-hidden="true"
            variants={wordVariants}
            className="inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

export default TextReveal;

