/**
 * Client-safe image URL normalizer for Horologe Royale timepieces.
 * Preserves data:/blob:/http:/https:/root-relative URLs immediately, converts
 * /api/media/products/... into direct /uploads/products/... paths, and
 * falls back cleanly to /logo.png.
 */
export function normalizeProductImageUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '/logo.png';
  const trimmed = url.trim();
  if (!trimmed || trimmed === '/logo.png' || trimmed === 'logo.png') return '/logo.png';

  // Data URIs, Blob URLs, Remote external images (http/https)
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }

  // Rewrite /api/media/products/<filename> -> /uploads/products/<filename>
  if (trimmed.startsWith('/api/media/products/')) {
    const filename = trimmed.slice('/api/media/products/'.length);
    return `/uploads/products/${filename}`;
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

  // products/ without leading slash
  if (trimmed.startsWith('products/')) {
    return `/uploads/${trimmed}`;
  }

  // Bare filename (e.g. "omega-speedmaster-1.webp") -> prefix with /uploads/products/
  return `/uploads/products/${trimmed}`;
}
