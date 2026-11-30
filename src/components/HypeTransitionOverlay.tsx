"use client";

import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface HypeTransitionOverlayProps {
  isActive: boolean;
}

export function useHypeTransition(onBeforeTransition?: () => void) {
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Back-Button Safety: Reset state if restored from bfcache
  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setIsTransitioning(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const triggerHype = useCallback(
    (e?: React.MouseEvent) => {
      // Preserve new-tab clicks (Cmd/Ctrl + click, middle click, etc.)
      if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1)) {
        return;
      }
      if (e) {
        e.preventDefault();
      }

      if (onBeforeTransition) {
        onBeforeTransition();
      }

      setIsTransitioning(true);

      // Execute navigation after luxury animation sequence (~620ms)
      const timer = setTimeout(() => {
        window.location.href = "/hype/";
      }, 620);

      return () => clearTimeout(timer);
    },
    [onBeforeTransition]
  );

  return {
    isTransitioning,
    triggerHype,
    setIsTransitioning,
  };
}

export default function HypeTransitionOverlay({
  isActive,
}: HypeTransitionOverlayProps) {
  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          key="hype-curtain-overlay"
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: "0%" }}
          exit={{ opacity: 0 }}
          transition={{
            duration: 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="fixed inset-0 z-[9999] pointer-events-auto flex flex-col items-center justify-center bg-[#121726] text-[#FAF6F0] overflow-hidden select-none"
          style={{ willChange: "transform, opacity" }}
        >
          {/* Subtle champagne-gold ambient radial glow */}
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(157,126,80,0.12)_0%,transparent_70%)]" />

          {/* Top & Bottom hairline borders matching Hype branding */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#9D7E50]/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#9D7E50]/40 to-transparent" />

          {/* Center Brand & Staging */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.38,
              delay: 0.12,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative flex flex-col items-center justify-center px-6"
          >
            {/* Hype Logo Frame */}
            <div className="relative mb-5 flex items-center justify-center">
              <img
                src="/assets/logo-button.png"
                alt="Hype Archive"
                className="h-12 sm:h-14 md:h-16 w-auto object-contain drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]"
              />
            </div>

            {/* Shimmer hairline indicator */}
            <div className="w-24 sm:w-32 h-[1.5px] bg-[#2C364D] relative overflow-hidden mb-3.5">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{
                  repeat: Infinity,
                  duration: 0.65,
                  ease: "easeInOut",
                }}
                className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-[#9D7E50] to-transparent"
              />
            </div>

            {/* Micro Caption */}
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.3 }}
              className="text-[10px] sm:text-[11px] uppercase tracking-[0.28em] font-mono text-[#D4C6B3]/80"
            >
              ENTERING HYPE ARCHIVE
            </motion.span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
