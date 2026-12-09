import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { serveMediaFile } from '@/lib/mediaStream';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    if (!filename) {
      return new NextResponse('Product media file not specified', { status: 400 });
    }

    let decodedFilename = filename;
    try {
      decodedFilename = decodeURIComponent(filename);
    } catch {
      decodedFilename = filename;
    }

    // Strict sanitization against directory traversal
    const safeFilename = path.basename(decodedFilename);

    const candidatePaths = [
      path.join(process.cwd(), 'public', 'uploads', 'products', safeFilename),
      path.join(process.cwd(), 'public', 'uploads', safeFilename),
      path.join(process.cwd(), 'public', 'assets', safeFilename),
      path.join(process.cwd(), 'public', safeFilename),
    ];

    let filePath: string | null = null;
    for (const cand of candidatePaths) {
      if (
        fs.existsSync(/*turbopackIgnore: true*/ cand) &&
        fs.statSync(/*turbopackIgnore: true*/ cand).isFile()
      ) {
        filePath = cand;
        break;
      }
    }

    if (!filePath) {
      return new NextResponse('Product media file not found', { status: 404 });
    }

    return serveMediaFile(request, filePath);
  } catch (error: unknown) {
    console.error('Failed to stream product media asset:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
