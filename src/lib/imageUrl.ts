/**
 * Generic client- and server-safe media URL normalizer for Horologe Royale
 * (banners, insights, editorial videos, navigation drawers, and assets).
 * Rewrites `/api/media/<subpath>` into direct static `/uploads/<subpath>`
 * so Nginx serves assets from disk without Node.js proxying.
 */
export function normalizeMediaUrl(
  url?: string | null,
  fallback = ''
): string {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;

  // Data URIs, Blob URLs, Remote external assets (http/https)
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }

  // Rewrite /api/media/<subpath> -> /uploads/<subpath>
  if (trimmed.startsWith('/api/media/')) {
    const subpath = trimmed.slice('/api/media/'.length);
    return `/uploads/${subpath}`;
  }

  // Root-relative path (e.g. /uploads/..., /assets/..., /image.jpg)
  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  // Uploads/ or assets/ without leading slash
  if (trimmed.startsWith('uploads/') || trimmed.startsWith('assets/')) {
    return `/${trimmed}`;
  }

  return trimmed;
}

/**
 * Client-safe image URL normalizer for Horologe Royale timepieces.
 * Preserves data:/blob:/http:/https:/root-relative URLs immediately, converts
 * /api/media/products/... into direct /uploads/products/... paths, and
 * falls back cleanly to /logo.png.
 */
export function normalizeProductImageUrl(url?: string | null): string {
  const base = normalizeMediaUrl(url, '/logo.png');
  if (!base || base === '/logo.png' || base === 'logo.png') return '/logo.png';

  if (
    base.startsWith('data:') ||
    base.startsWith('blob:') ||
    base.startsWith('http://') ||
    base.startsWith('https://') ||
    base.startsWith('/')
  ) {
    return base;
  }

  // products/ without leading slash
  if (base.startsWith('products/')) {
    return `/uploads/${base}`;
  }

  // Bare filename (e.g. "omega-speedmaster-1.webp") -> prefix with /uploads/products/
  return `/uploads/products/${base}`;
}
