import fs from 'fs/promises';
import path from 'path';
import { optimizeUploadedImageBuffer } from '@/lib/optimizeImage';

/**
 * If an incoming product image URL is a raw `data:image/...;base64,...` string,
 * decodes and optimizes it with sharp (max 1800px, auto-oriented, WebP q82),
 * writes it under `public/uploads/products/`, and returns `/uploads/products/<filename>`.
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

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
  await fs.mkdir(uploadDir, { recursive: true });

  const rawBuffer = Buffer.from(base64Payload, 'base64');
  const optimized = await optimizeUploadedImageBuffer(rawBuffer, mime);

  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filename = `product-${uniqueId}${optimized.ext}`;
  const targetPath = path.join(uploadDir, filename);

  await fs.writeFile(/*turbopackIgnore: true*/ targetPath, optimized.buffer);

  return `/uploads/products/${filename}`;
}

/**
 * Checks an array of timepiece image URLs for legacy `data:image/...` base64 blobs.
 * If any are found, converts and compresses them to WebP files under `public/uploads/products/`,
 * writes the cleaned array back to MongoDB once (if `productId` is supplied), and returns it.
 */
export async function healTimepieceDataUriImages(
  productId: unknown,
  rawImages: unknown
): Promise<string[]> {
  const images = Array.isArray(rawImages)
    ? rawImages.map((img) => (typeof img === 'string' ? img : ''))
    : [];

  const hasLegacyDataUri = images.some((img) =>
    img.trim().startsWith('data:image/')
  );
  if (!hasLegacyDataUri) {
    return images;
  }

  const healed = await Promise.all(
    images.map((img) => (img ? persistProductImageIfDataUri(img) : Promise.resolve(img)))
  );

  if (productId) {
    try {
      const { Timepiece } = await import('@/models/Timepiece');
      await Timepiece.updateOne({ _id: productId }, { $set: { images: healed } });
    } catch (err) {
      console.warn('[HEAL_LEGACY_DATA_URI_UPDATE_ERROR]:', err);
    }
  }

  return healed;
}
