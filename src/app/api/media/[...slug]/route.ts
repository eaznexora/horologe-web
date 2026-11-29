import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

const MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  try {
    const { slug } = await context.params;

    if (!slug || !Array.isArray(slug) || slug.length === 0) {
      return new NextResponse('Media path not specified', { status: 400 });
    }

    // Sanitize path segments to prevent directory traversal
    const safeSegments = slug.map((seg) =>
      path.basename(seg).replace(/[^a-zA-Z0-9_.-]/g, '_')
    );
    const filePath = path.join(process.cwd(), 'public', 'uploads', ...safeSegments);

    try {
      const stats = await fs.stat(filePath);
      if (!stats.isFile()) {
        return new NextResponse('Not found', { status: 404 });
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      const fileBuffer = await fs.readFile(filePath);

      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': stats.size.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    } catch {
      return new NextResponse('Media asset not found', { status: 404 });
    }
  } catch (error: any) {
    console.error('Error serving media asset:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
