import React from "react";
import Link from "next/link";

interface BannerLinkProps {
  href?: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  "aria-label"?: string;
}

export default function BannerLink({
  href,
  children,
  className = "",
  style,
  "aria-label": ariaLabel,
}: BannerLinkProps) {
  const cleanHref = href?.trim();
  if (!cleanHref) {
    return <>{children}</>;
  }

  if (cleanHref.startsWith("http://") || cleanHref.startsWith("https://")) {
    return (
      <a
        href={cleanHref}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        style={style}
        aria-label={ariaLabel}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={cleanHref} className={className} style={style} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

