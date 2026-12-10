"use client";

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  useMemo,
  VideoHTMLAttributes,
} from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface LazyVideoProps extends VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  rootMargin?: string;
  priority?: boolean;
  viewport?: "all" | "desktop" | "mobile";
  wrapperClassName?: string;
  sources?: Array<{ src: string; type: string }>;
  poster?: string;
}

export default function LazyVideo({
  src,
  rootMargin = "400px",
  priority = false,
  viewport = "all",
  wrapperClassName = "relative w-full h-full bg-[#1E1915] bg-gradient-to-br from-[#27201A] via-[#1E1915] to-[#14110E] overflow-hidden",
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
  onPlaying,
  ...props
}: LazyVideoProps) {
  const [matchesViewport, setMatchesViewport] = useState<boolean>(viewport === "all");
  const [pageReady, setPageReady] = useState<boolean>(priority);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(priority);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevSourcesKeyRef = useRef<string>("");

  const sourcesKey = useMemo(
    () =>
      sources && sources.length > 0
        ? sources.map((s) => `${s.src}|${s.type}`).join(";")
        : "",
    [sources]
  );

  // Skip mounting <video> inside hidden CSS breakpoints so mobile never buffers desktop videos
  useIsomorphicLayoutEffect(() => {
    if (viewport === "all" || typeof window === "undefined") {
      setMatchesViewport(true);
      return;
    }

    const mq = window.matchMedia("(min-width: 768px)");
    const syncViewport = () => {
      setMatchesViewport(viewport === "desktop" ? mq.matches : !mq.matches);
    };

    syncViewport();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", syncViewport);
      return () => mq.removeEventListener("change", syncViewport);
    }
    mq.addListener(syncViewport);
    return () => mq.removeListener(syncViewport);
  }, [viewport]);

  // When priority is true, start immediately on mount; otherwise defer until post-paint idle
  useEffect(() => {
    if (priority) {
      setPageReady(true);
      setIsNearViewport(true);
      return;
    }

    if (!matchesViewport || typeof window === "undefined") return;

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
  }, [priority, matchesViewport]);

  useEffect(() => {
    setIsLoaded(false);
  }, [src, sourcesKey, matchesViewport]);

  useEffect(() => {
    if (priority) {
      setIsNearViewport(true);
      return;
    }

    if (!matchesViewport || typeof window === "undefined") return;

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
  }, [priority, rootMargin, matchesViewport]);

  const shouldLoad = matchesViewport && pageReady && isNearViewport;

  const syncDomAutoplayAttrs = useCallback(
    (el: HTMLVideoElement) => {
      if (muted) {
        el.muted = true;
        el.defaultMuted = true;
        el.setAttribute("muted", "");
      }
      if (playsInline) {
        el.playsInline = true;
        el.setAttribute("playsinline", "");
        el.setAttribute("webkit-playsinline", "");
      }
      el.loop = loop;
    },
    [loop, muted, playsInline]
  );

  const triggerPlayback = useCallback(() => {
    const v = videoRef.current;
    if (!v || !autoPlay) return;

    syncDomAutoplayAttrs(v);
    if (!v.paused && !v.ended && v.readyState > 2) return;

    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        if (muted) {
          v.muted = true;
          v.defaultMuted = true;
        }
        v.play().catch(() => {});
      });
    }
  }, [autoPlay, muted, syncDomAutoplayAttrs]);

  // Synchronous callback ref ensures iOS Safari sees muted + playsinline before autoplay check
  const setVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      videoRef.current = el;
      if (!el) return;
      syncDomAutoplayAttrs(el);
      if (autoPlay && shouldLoad) {
        el.play().catch(() => {});
      }
    },
    [autoPlay, shouldLoad, syncDomAutoplayAttrs]
  );

  useEffect(() => {
    if (!shouldLoad) {
      prevSourcesKeyRef.current = "";
      return;
    }
    const v = videoRef.current;
    if (!v) return;

    if (v.readyState >= 2) {
      setIsLoaded(true);
    }

    if (sources && sources.length > 0 && prevSourcesKeyRef.current !== sourcesKey) {
      prevSourcesKeyRef.current = sourcesKey;
      v.load();
    } else if (!sources || sources.length === 0) {
      prevSourcesKeyRef.current = "";
    }

    triggerPlayback();

    const checkTimer = window.setTimeout(() => {
      const current = videoRef.current;
      if (current && autoPlay && (current.paused || current.ended)) {
        triggerPlayback();
      }
    }, 150);

    return () => window.clearTimeout(checkTimer);
  }, [shouldLoad, src, sourcesKey, autoPlay, triggerPlayback]);

  // Keep active videos playing when visible, on tab focus, or on first mobile touch/scroll
  useEffect(() => {
    if (!shouldLoad || typeof window === "undefined") return;

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        triggerPlayback();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleUserUnlock = () => {
      const v = videoRef.current;
      if (v && autoPlay && (v.paused || v.ended)) {
        triggerPlayback();
      }
    };
    window.addEventListener("touchstart", handleUserUnlock, { once: true, passive: true });
    window.addEventListener("scroll", handleUserUnlock, { once: true, passive: true });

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
      window.removeEventListener("touchstart", handleUserUnlock);
      window.removeEventListener("scroll", handleUserUnlock);
      visibilityObserver?.disconnect();
    };
  }, [shouldLoad, autoPlay, triggerPlayback]);

  return (
    <div ref={containerRef} className={wrapperClassName}>
      {matchesViewport ? (
        <video
          ref={setVideoRef}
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
          onPlaying={(e) => {
            setIsLoaded(true);
            onPlaying?.(e);
          }}
          {...props}
        >
          {shouldLoad && sources && sources.length > 0
            ? sources.map((s, idx) => <source key={idx} src={s.src} type={s.type} />)
            : null}
        </video>
      ) : null}
    </div>
  );
}
