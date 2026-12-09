"use client";

import React, { useState, useEffect, useRef, useCallback, VideoHTMLAttributes } from "react";

interface LazyVideoProps extends VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  rootMargin?: string;
  priority?: boolean;
  sources?: Array<{ src: string; type: string }>;
  poster?: string;
}

export default function LazyVideo({
  src,
  rootMargin = "400px",
  priority = false,
  sources,
  poster,
  autoPlay = true,
  loop = true,
  muted = true,
  playsInline = true,
  className = "",
  style,
  onLoadedMetadata,
  onLoadedData,
  onCanPlay,
  ...props
}: LazyVideoProps) {
  const [pageReady, setPageReady] = useState<boolean>(priority);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(priority);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // When priority is true, start immediately on mount; otherwise defer until post-paint idle
  useEffect(() => {
    if (priority) {
      setPageReady(true);
      setIsNearViewport(true);
      return;
    }

    if (typeof window === "undefined") return;

    let cancelled = false;
    let delayTimer: number | undefined;
    let idleId: number | undefined;

    const scheduleReady = () => {
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };

      const startPostPaintTimer = () => {
        if (cancelled) return;
        delayTimer = window.setTimeout(() => {
          if (!cancelled) setPageReady(true);
        }, 600);
      };

      if (typeof win.requestIdleCallback === "function") {
        idleId = win.requestIdleCallback(startPostPaintTimer, { timeout: 1000 });
      } else {
        startPostPaintTimer();
      }
    };

    if (document.readyState === "complete") {
      scheduleReady();
    } else {
      window.addEventListener("load", scheduleReady, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", scheduleReady);
      if (delayTimer !== undefined) window.clearTimeout(delayTimer);
      const win = window as Window & {
        cancelIdleCallback?: (id: number) => void;
      };
      if (idleId !== undefined && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
    };
  }, [priority]);

  useEffect(() => {
    setIsLoaded(false);
  }, [src]);

  useEffect(() => {
    if (priority) {
      setIsNearViewport(true);
      return;
    }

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

    const currentEl = containerRef.current;
    if (currentEl) {
      observer.observe(currentEl);
    }

    return () => {
      observer.disconnect();
    };
  }, [priority, rootMargin]);

  const shouldLoad = pageReady && isNearViewport;

  const triggerPlayback = useCallback(() => {
    const v = videoRef.current;
    if (!v || !autoPlay) return;

    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.loop = loop;

    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        v.muted = true;
        v.play().catch(() => {});
      });
    }
  }, [autoPlay, loop]);

  useEffect(() => {
    if (!shouldLoad) return;
    const v = videoRef.current;
    if (!v) return;

    if (v.readyState >= 2) {
      setIsLoaded(true);
    }

    if (sources && sources.length > 0) {
      v.load();
    }

    triggerPlayback();
  }, [shouldLoad, src, sources, triggerPlayback]);

  // Keep visible priority videos playing in sync when entering viewport or returning to tab
  useEffect(() => {
    if (!shouldLoad || typeof window === "undefined") return;

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        triggerPlayback();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let visibilityObserver: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window && containerRef.current) {
      visibilityObserver = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            triggerPlayback();
          }
        },
        { threshold: 0.05 }
      );
      visibilityObserver.observe(containerRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visibilityObserver?.disconnect();
    };
  }, [shouldLoad, triggerPlayback]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#1E1915] bg-gradient-to-br from-[#27201A] via-[#1E1915] to-[#14110E] overflow-hidden"
    >
      <video
        ref={videoRef}
        src={sources && sources.length > 0 ? undefined : shouldLoad ? src : undefined}
        className={`${className} transition-opacity duration-500 ease-out ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        style={style}
        autoPlay={autoPlay}
        muted={muted}
        playsInline={playsInline}
        loop={loop}
        disablePictureInPicture
        poster={poster}
        preload={shouldLoad ? "auto" : "none"}
        onLoadedMetadata={(e) => {
          triggerPlayback();
          onLoadedMetadata?.(e);
        }}
        onLoadedData={(e) => {
          setIsLoaded(true);
          triggerPlayback();
          onLoadedData?.(e);
        }}
        onCanPlay={(e) => {
          setIsLoaded(true);
          triggerPlayback();
          onCanPlay?.(e);
        }}
        {...props}
      >
        {shouldLoad && sources && sources.length > 0
          ? sources.map((s, idx) => <source key={idx} src={s.src} type={s.type} />)
          : null}
      </video>
    </div>
  );
}
