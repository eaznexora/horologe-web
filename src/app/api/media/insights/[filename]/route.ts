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
    let decodedFilename = filename;
    try {
      decodedFilename = decodeURIComponent(filename);
    } catch {
      decodedFilename = filename;
    }

    // Strict sanitization against directory traversal
    const safeFilename = path.basename(decodedFilename);
    const filePath = path.join(process.cwd(), 'public', 'uploads', 'insights', safeFilename);

    if (
      !fs.existsSync(/*turbopackIgnore: true*/ filePath) ||
      !fs.statSync(/*turbopackIgnore: true*/ filePath).isFile()
    ) {
      return new NextResponse('Media file not found', { status: 404 });
    }

    return serveMediaFile(request, filePath);
  } catch (error: unknown) {
    console.error('Failed to stream insights media asset:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
