import fs from 'fs/promises';
import path from 'path';

const DATA_IMAGE_EXT_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
};

/**
 * If an incoming product image URL is a raw `data:image/...;base64,...` string,
 * decodes it to disk under `public/uploads/products/` and returns the lightweight
 * `/api/media/products/<filename>` path so MongoDB stays free of multi-MB base64 blobs.
 */
export async function persistProductImageIfDataUri(
  url?: string | null
): Promise<string> {
  if (!url || typeof url !== 'string') return '/logo.png';
  const trimmed = url.trim();
  if (!trimmed) return '/logo.png';

  if (!trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i.exec(trimmed);
  if (!match) {
    return '/logo.png';
  }

  const mime = match[1].toLowerCase();
  const base64Payload = match[2];
  const ext = DATA_IMAGE_EXT_MAP[mime] || '.png';

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
  await fs.mkdir(uploadDir, { recursive: true });

  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filename = `product-${uniqueId}${ext}`;
  const targetPath = path.join(uploadDir, filename);

  const buffer = Buffer.from(base64Payload, 'base64');
  await fs.writeFile(/*turbopackIgnore: true*/ targetPath, buffer);

  return `/api/media/products/${filename}`;
}
