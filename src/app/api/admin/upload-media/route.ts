import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { optimizeUploadedImageBuffer } from '@/lib/optimizeImage';

export const dynamic = 'force-dynamic';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/avif',
  'image/gif',
  'video/mp4',
  'video/webm',
]);

const EXTENSION_MAP: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

const ALLOWED_FOLDERS = new Set(['products', 'banners', 'insights', 'team']);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file payload provided.' }, { status: 400 });
    }

    const mimeType = file.type;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid media format (${mimeType || 'unknown'}). Permitted formats: PNG, JPG, WEBP, AVIF, GIF, MP4, WEBM.`,
        },
        { status: 400 }
      );
    }

    const folderParam = (formData.get('folder') as string | null)?.toLowerCase().trim() || '';
    const subfolder = ALLOWED_FOLDERS.has(folderParam) ? folderParam : 'banners';

    // Ensure public/uploads/[subfolder] directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', subfolder);
    await fs.mkdir(uploadDir, { recursive: true });

    const originalName = file.name || `${subfolder}_upload`;
    const originalExt = path.extname(originalName).toLowerCase();
    const baseName =
      path.basename(originalName, originalExt).replace(/[^a-zA-Z0-9_-]/g, '_') ||
      `${subfolder}_asset`;

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    let outputBuffer: Buffer = rawBuffer;
    let outputExt = originalExt || EXTENSION_MAP[mimeType] || '.bin';
    let outputMimeType = mimeType;

    if (mimeType.startsWith('image/')) {
      const optimized = await optimizeUploadedImageBuffer(rawBuffer, mimeType);
      outputBuffer = optimized.buffer;
      outputExt = optimized.ext;
      outputMimeType = optimized.mimeType;
    }

    const safeFilename = `${Date.now()}-${baseName}${outputExt}`;
    const targetPath = path.join(uploadDir, safeFilename);
    await fs.writeFile(/*turbopackIgnore: true*/ targetPath, outputBuffer);

    const mediaUrl = `/api/media/${subfolder}/${safeFilename}`;

    return NextResponse.json({
      success: true,
      url: mediaUrl,
      filename: safeFilename,
      mimeType: outputMimeType,
      size: outputBuffer.byteLength,
      originalSize: file.size,
    });
  } catch (error: any) {
    console.error('Failed to process uploaded media:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Media upload failed' },
      { status: 500 }
    );
  }
}
