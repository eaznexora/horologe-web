export function sanitizePhoneDigits(raw?: string | null): string {
  if (!raw) return "";
  return String(raw).replace(/\D/g, "");
}

export function buildWhatsAppUrl(
  rawWhatsappNumber?: string | null,
  fallbackWhatsappUrl?: string | null
): string {
  const digitsFromNumber = sanitizePhoneDigits(rawWhatsappNumber);
  if (digitsFromNumber.length >= 6) {
    return `https://wa.me/${digitsFromNumber}`;
  }
  const digitsFromFallback = sanitizePhoneDigits(fallbackWhatsappUrl);
  if (digitsFromFallback.length >= 6) {
    return `https://wa.me/${digitsFromFallback}`;
  }
  if (fallbackWhatsappUrl && /^https?:\/\//i.test(fallbackWhatsappUrl.trim())) {
    return fallbackWhatsappUrl.trim();
  }
  return "https://wa.me/919967589330";
}

export function buildTelUrl(
  rawPhone?: string | null,
  fallbackTelUrl?: string | null
): string {
  if (rawPhone && rawPhone.trim()) {
    const clean = rawPhone.replace(/[^0-9+]/g, "");
    if (clean.replace(/\+/g, "").length >= 6) {
      return `tel:${clean}`;
    }
  }
  if (fallbackTelUrl && fallbackTelUrl.trim()) {
    return fallbackTelUrl.trim();
  }
  return "tel:+919967589330";
}

export function normalizeInstagramHandle(
  explicitHandle?: string | null,
  instagramUrl?: string | null
): string {
  if (explicitHandle && explicitHandle.trim()) {
    const cleaned = explicitHandle.trim().replace(/^@+/, "");
    if (cleaned) return `@${cleaned}`;
  }
  if (instagramUrl && instagramUrl.trim()) {
    try {
      const normalized = instagramUrl.startsWith("http")
        ? instagramUrl.trim()
        : `https://${instagramUrl.trim()}`;
      const parsed = new URL(normalized);
      const seg = parsed.pathname.split("/").filter(Boolean)[0];
      if (seg) return `@${seg.replace(/^@+/, "")}`;
    } catch {
      // ignore invalid url
    }
  }
  return "@horologeroyal";
}
