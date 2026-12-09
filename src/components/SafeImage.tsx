"use client";

import React, { useState, useEffect } from "react";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

/**
 * Client-safe `<img>` wrapper that falls back gracefully to `fallbackSrc`
 * on load error, allowing Server Components to render fallback-protected images.
 */
export default function SafeImage({
  src,
  fallbackSrc = "/logo.png",
  onError,
  alt = "",
  ...props
}: SafeImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState(src || fallbackSrc);
  const [hasFallenBack, setHasFallenBack] = useState(false);

  useEffect(() => {
    setResolvedSrc(src || fallbackSrc);
    setHasFallenBack(false);
  }, [src, fallbackSrc]);

  return (
    <img
      {...props}
      src={resolvedSrc}
      alt={alt}
      onError={(e) => {
        if (!hasFallenBack && resolvedSrc !== fallbackSrc) {
          setHasFallenBack(true);
          setResolvedSrc(fallbackSrc);
        }
        onError?.(e);
      }}
    />
  );
}
