"use client";

import React, { useState, useEffect, useRef, VideoHTMLAttributes } from "react";

interface LazyVideoProps extends VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  rootMargin?: string;
  sources?: Array<{ src: string; type: string }>;
  poster?: string;
}

export default function LazyVideo({
  src,
  rootMargin = "300px",
  sources,
  poster,
  autoPlay = true,
  loop = true,
  muted = true,
  playsInline = true,
  className = "",
  style,
  ...props
}: LazyVideoProps) {
  const [isNearViewport, setIsNearViewport] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!("IntersectionObserver" in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    const currentEl = videoRef.current;
    if (currentEl) {
      observer.observe(currentEl);
    }

    return () => {
      observer.disconnect();
    };
  }, [rootMargin]);

  useEffect(() => {
    if (!isNearViewport) return;
    const v = videoRef.current;
    if (!v) return;

    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.loop = loop;

    if (autoPlay) {
      const playPromise = v.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          v.muted = true;
          v.play().catch(() => {});
        });
      }
    }
  }, [isNearViewport, autoPlay, loop, src]);

  return (
    <video
      ref={videoRef}
      className={className}
      style={style}
      muted={muted}
      playsInline={playsInline}
      loop={loop}
      poster={poster}
      preload={isNearViewport ? "metadata" : "none"}
      {...props}
    >
      {isNearViewport && (
        <>
          {sources && sources.length > 0 ? (
            sources.map((s, idx) => <source key={idx} src={s.src} type={s.type} />)
          ) : (
            <source src={src} type={src.endsWith(".webm") ? "video/webm" : "video/mp4"} />
          )}
        </>
      )}
    </video>
  );
}
