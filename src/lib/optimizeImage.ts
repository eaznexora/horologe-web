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

export interface OptimizeImageOptions {
  /**
   * When true, PNG inputs stay PNG (lossless compression without flattening)
   * and WebP inputs use high alphaQuality so transparent logos stay razor-sharp.
   */
  preserveTransparency?: boolean;
}

/**
 * Automatically orients (EXIF), downscales oversized dimensions (> 1800px),
 * and re-encodes uploaded images cleanly via sharp without flattening transparency.
 * Falls back cleanly to the original buffer if sharp cannot decode the input.
 */
export async function optimizeUploadedImageBuffer(
  inputBuffer: Buffer,
  fallbackMimeType = 'image/jpeg',
  options: OptimizeImageOptions = {}
): Promise<OptimizedImageResult> {
  try {
    const normalizedMime = fallbackMimeType.toLowerCase();
    const pipeline = sharp(inputBuffer)
      .rotate()
      .resize({
        width: options.preserveTransparency ? 1200 : 1800,
        height: options.preserveTransparency ? 1200 : 1800,
        fit: 'inside',
        withoutEnlargement: true,
      });

    if (options.preserveTransparency && normalizedMime === 'image/png') {
      const optimizedPng = await pipeline
        .png({ compressionLevel: 8, adaptiveFiltering: true })
        .toBuffer();

      return {
        buffer: optimizedPng,
        ext: '.png',
        mimeType: 'image/png',
      };
    }

    const optimizedBuffer = await pipeline
      .webp({
        quality: options.preserveTransparency ? 92 : 82,
        alphaQuality: 100,
      })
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
