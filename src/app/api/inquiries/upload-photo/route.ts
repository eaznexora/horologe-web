import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { optimizeUploadedImageBuffer } from '@/lib/optimizeImage';

export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12 MB cap per watch photo

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/avif',
]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No watch photograph provided.' },
        { status: 400 }
      );
    }

    const mimeType = (file.type || '').toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Unsupported image format. Please upload PNG, JPG, WEBP, or AVIF photographs.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: 'Each watch photograph must be 12 MB or smaller.',
        },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'inquiries');
    await fs.mkdir(uploadDir, { recursive: true });

    const originalExt = path.extname(file.name || 'watch.jpg').toLowerCase();
    const baseName =
      path
        .basename(file.name || 'watch', originalExt)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 48) || 'valuation';

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const optimized = await optimizeUploadedImageBuffer(rawBuffer, mimeType);

    const safeFilename = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${baseName}${optimized.ext}`;
    const targetPath = path.join(uploadDir, safeFilename);
    await fs.writeFile(/*turbopackIgnore: true*/ targetPath, optimized.buffer);

    return NextResponse.json(
      {
        success: true,
        url: `/uploads/inquiries/${safeFilename}`,
        filename: safeFilename,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const msg =
      error instanceof Error ? error.message : 'Failed to upload photograph';
    console.error('[API_INQUIRIES_UPLOAD_PHOTO_ERROR]:', error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
