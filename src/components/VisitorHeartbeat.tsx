"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SESSION_STORAGE_KEY = "horologe_visitor_sid";
const HEARTBEAT_INTERVAL_MS = 25_000;

function getOrCreateVisitorSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;

    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `hv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `hv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getClientDeviceType(): "Desktop" | "Mobile" | "Tablet" {
  if (typeof window === "undefined") return "Desktop";
  const width = window.innerWidth;
  if (width > 0 && width < 768) return "Mobile";
  if (width >= 768 && width <= 1024 && navigator.maxTouchPoints > 0) return "Tablet";
  return "Desktop";
}

export default function VisitorHeartbeat() {
  const pathname = usePathname();
  const sessionIdRef = useRef<string>("");
  const lastRecordedPathRef = useRef<string>("");

  useEffect(() => {
    if (!pathname || pathname === "/admin" || pathname.startsWith("/admin/")) {
      return;
    }

    if (!sessionIdRef.current) {
      sessionIdRef.current = getOrCreateVisitorSessionId();
    }

    const sendHeartbeat = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      const sid = sessionIdRef.current || getOrCreateVisitorSessionId();
      if (!sid) return;

      const isNewView = lastRecordedPathRef.current !== pathname;
      if (isNewView) {
        lastRecordedPathRef.current = pathname;
      }

      fetch("/api/analytics/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          currentPath: pathname,
          deviceType: getClientDeviceType(),
          isNewView,
        }),
        keepalive: true,
      }).catch(() => {
        // Ignore silent background telemetry failures
      });
    };

    sendHeartbeat();

    const intervalId = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        sendHeartbeat();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [pathname]);

  return null;
}
