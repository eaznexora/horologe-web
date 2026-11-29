"use client";

import React from "react";
import { motion } from "framer-motion";

const LUXURY_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1.0];

interface ArticleMotionWrapperProps {
  breadcrumbAndHeader: React.ReactNode;
  featurePhoto: React.ReactNode;
  essayAndCta: React.ReactNode;
  relatedStories?: React.ReactNode;
}

export default function ArticleMotionWrapper({
  breadcrumbAndHeader,
  featurePhoto,
  essayAndCta,
  relatedStories,
}: ArticleMotionWrapperProps) {
  return (
    <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 space-y-10 sm:space-y-12">
      {/* 1. Header & Breadcrumb (opacity: 0 -> 1, y: 6 -> 0, 0.45s) */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXURY_EASE }}
        className="space-y-10"
      >
        {breadcrumbAndHeader}
      </motion.div>

      {/* 2. Feature Image, Article Body & Bottom CTA (opacity: 0 -> 1, y: 8 -> 0, 0.5s, delay: 0.08s) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08, ease: LUXURY_EASE }}
        className="space-y-10 sm:space-y-12"
      >
        {featurePhoto}
        {essayAndCta}
      </motion.div>

      {/* 3. Related Stories Section */}
      {relatedStories && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14, ease: LUXURY_EASE }}
        >
          {relatedStories}
        </motion.div>
      )}
    </div>
  );
}
