import sharp from 'sharp';

export interface OptimizedImageResult {
  buffer: Buffer;
  ext: string;
  mimeType: string;
}

const FALLBACK_EXT_BY_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
};

/**
 * Automatically orients (EXIF), downscales oversized dimensions (> 1800px),
 * and re-encodes uploaded images as compact WebP (quality 82) via sharp.
 * Falls back cleanly to the original buffer if sharp cannot decode the input.
 */
export async function optimizeUploadedImageBuffer(
  inputBuffer: Buffer,
  fallbackMimeType = 'image/jpeg'
): Promise<OptimizedImageResult> {
  try {
    const optimizedBuffer = await sharp(inputBuffer)
      .rotate()
      .resize({
        width: 1800,
        height: 1800,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();

    return {
      buffer: optimizedBuffer,
      ext: '.webp',
      mimeType: 'image/webp',
    };
  } catch (err) {
    console.warn('[OPTIMIZE_IMAGE_FALLBACK]: Using original buffer due to sharp error:', err);
    return {
      buffer: inputBuffer,
      ext: FALLBACK_EXT_BY_MIME[fallbackMimeType.toLowerCase()] || '.jpg',
      mimeType: fallbackMimeType,
    };
  }
}
