"use client";

import React, { useState, useEffect, useRef, ReactNode } from "react";

interface ViewportSectionProps {
  children: ReactNode;
  rootMargin?: string;
  minHeight?: string | number;
  className?: string;
  id?: string;
  as?: React.ElementType;
  placeholder?: ReactNode;
}

export default function ViewportSection({
  children,
  rootMargin = "300px",
  minHeight = "150px",
  className = "",
  id,
  as: Component = "div",
  placeholder,
}: ViewportSectionProps) {
  const [hasEntered, setHasEntered] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!("IntersectionObserver" in window)) {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    const currentEl = sectionRef.current;
    if (currentEl) {
      observer.observe(currentEl);
    }

    return () => {
      observer.disconnect();
    };
  }, [rootMargin]);

  return (
    <Component
      ref={sectionRef}
      id={id}
      className={className}
      style={!hasEntered && minHeight ? { minHeight } : undefined}
    >
      {hasEntered ? (
        children
      ) : (
        placeholder || <div style={{ minHeight }} className="w-full pointer-events-none" aria-hidden="true" />
      )}
    </Component>
  );
}
