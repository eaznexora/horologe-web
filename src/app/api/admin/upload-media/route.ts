import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { optimizeUploadedImageBuffer } from '@/lib/optimizeImage';

const execFileAsync = promisify(execFile);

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
  'video/quicktime',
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
  'video/quicktime': '.mp4',
};

const ALLOWED_FOLDERS = new Set(['products', 'banners', 'insights', 'team']);

/**
 * Optimizes uploaded videos using ffmpeg with faststart (`moov` atom at file start),
 * H.264/AAC MP4 capped to 1920px width for immediate Frame-1 playback on mobile & desktop.
 * Falls back gracefully to saving the raw video buffer if ffmpeg is unavailable.
 */
async function transcodeVideoWithFaststart(
  rawBuffer: Buffer,
  rawExt: string,
  targetMp4Path: string
): Promise<number | null> {
  const tmpInputPath = path.join(
    os.tmpdir(),
    `hr-upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${rawExt || '.mp4'}`
  );
  try {
    await fs.writeFile(tmpInputPath, rawBuffer);
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-i',
        tmpInputPath,
        '-movflags',
        '+faststart',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '24',
        '-preset',
        'veryfast',
        '-vf',
        "scale='min(1920,iw)':-2",
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        targetMp4Path,
      ],
      { timeout: 120_000, maxBuffer: 10 * 1024 * 1024 }
    );
    const stat = await fs.stat(targetMp4Path);
    return stat.size;
  } catch (err) {
    console.warn('[UPLOAD_MEDIA_FFMPEG_FALLBACK]: Using raw video buffer:', err);
    await fs.unlink(targetMp4Path).catch(() => {});
    return null;
  } finally {
    await fs.unlink(tmpInputPath).catch(() => {});
  }
}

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
          error: `Invalid media format (${mimeType || 'unknown'}). Permitted formats: PNG, JPG, WEBP, AVIF, GIF, MP4, WEBM, MOV.`,
        },
        { status: 400 }
      );
    }

    const folderParam = (formData.get('folder') as string | null)?.toLowerCase().trim() || '';
    const subfolder = ALLOWED_FOLDERS.has(folderParam) ? folderParam : 'banners';
    const preserveTransparency = formData.get('preserveTransparency') === 'true';

    // Ensure public/uploads/[subfolder] directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', subfolder);
    await fs.mkdir(uploadDir, { recursive: true });

    const originalName = file.name || `${subfolder}_upload`;
    const originalExt = path.extname(originalName).toLowerCase();
    const baseName =
      path.basename(originalName, originalExt).replace(/[^a-zA-Z0-9_-]/g, '_') ||
      `${subfolder}_asset`;

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const timestamp = Date.now();
    let safeFilename = `${timestamp}-${baseName}${originalExt || EXTENSION_MAP[mimeType] || '.bin'}`;
    let outputMimeType = mimeType;
    let outputSize = rawBuffer.byteLength;

    if (mimeType.startsWith('image/')) {
      const optimized = await optimizeUploadedImageBuffer(rawBuffer, mimeType, {
        preserveTransparency,
      });
      safeFilename = `${timestamp}-${baseName}${optimized.ext}`;
      outputMimeType = optimized.mimeType;
      outputSize = optimized.buffer.byteLength;
      const targetPath = path.join(uploadDir, safeFilename);
      await fs.writeFile(/*turbopackIgnore: true*/ targetPath, optimized.buffer);
    } else if (mimeType.startsWith('video/')) {
      const mp4Filename = `${timestamp}-${baseName}.mp4`;
      const mp4Path = path.join(uploadDir, mp4Filename);
      const transcodedSize = await transcodeVideoWithFaststart(
        rawBuffer,
        originalExt || EXTENSION_MAP[mimeType] || '.mp4',
        mp4Path
      );

      if (transcodedSize !== null) {
        safeFilename = mp4Filename;
        outputMimeType = 'video/mp4';
        outputSize = transcodedSize;
      } else {
        const fallbackExt = originalExt || EXTENSION_MAP[mimeType] || '.mp4';
        safeFilename = `${timestamp}-${baseName}${fallbackExt}`;
        const fallbackPath = path.join(uploadDir, safeFilename);
        await fs.writeFile(/*turbopackIgnore: true*/ fallbackPath, rawBuffer);
      }
    } else {
      const targetPath = path.join(uploadDir, safeFilename);
      await fs.writeFile(/*turbopackIgnore: true*/ targetPath, rawBuffer);
    }

    const mediaUrl = `/uploads/${subfolder}/${safeFilename}`;

    return NextResponse.json({
      success: true,
      url: mediaUrl,
      filename: safeFilename,
      mimeType: outputMimeType,
      size: outputSize,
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
