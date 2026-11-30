/**
 * Client-safe image URL normalizer for Horologe Royale timepieces.
 * Converts /api/media/products/... into direct /uploads/products/...
 * to allow direct static serving by Next.js and Nginx, while supporting
 * bare filenames, absolute URLs, and fallback to /logo.png.
 */
export function normalizeProductImageUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '/logo.png';
  const trimmed = url.trim();
  if (!trimmed || trimmed === '/logo.png' || trimmed === 'logo.png') return '/logo.png';

  // Remote external images (http/https)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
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

  // Already starting with /uploads/ or /assets/
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) {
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

  // Root-relative path (e.g. /image.jpg)
  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  // Bare filename (e.g. "omega-speedmaster-1.webp") -> prefix with /uploads/products/
  return `/uploads/products/${trimmed}`;
}
