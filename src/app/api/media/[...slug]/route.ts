import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { serveMediaFile } from '@/lib/mediaStream';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  try {
    const { slug } = await context.params;

    if (!slug || !Array.isArray(slug) || slug.length === 0) {
      return new NextResponse('Media path not specified', { status: 400 });
    }

    // Sanitize path segments while preserving spaces and Unicode characters
    const safeSegments = slug.map((seg) => {
      let decoded = seg;
      try {
        decoded = decodeURIComponent(seg);
      } catch {
        decoded = seg;
      }
      return path.basename(decoded);
    });

    // Check candidate resolution paths
    const candidatePaths = [
      path.join(process.cwd(), 'public', 'uploads', ...safeSegments),
      path.join(process.cwd(), 'public', 'uploads', 'products', ...safeSegments),
      path.join(process.cwd(), 'public', 'assets', ...safeSegments),
      path.join(process.cwd(), 'public', ...safeSegments),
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
      return new NextResponse('Media asset not found', { status: 404 });
    }

    return serveMediaFile(request, filePath);
  } catch (error: unknown) {
    console.error('Error serving media asset:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
