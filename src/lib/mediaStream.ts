import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';

export const MEDIA_MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
};

const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';

/**
 * Streams a media file from disk with full RFC 9110 HTTP Range (`206 Partial Content`)
 * support for instant video seeking and first-frame playback.
 */
export function serveMediaFile(request: NextRequest, filePath: string): NextResponse {
  const stat = fs.statSync(/*turbopackIgnore: true*/ filePath);
  const fileSize = stat.size;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MEDIA_MIME_TYPES[ext] || 'application/octet-stream';

  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${fileSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const [, startStr, endStr] = match;
    let start: number;
    let end: number;

    if (!startStr && endStr) {
      // Suffix byte-range request: e.g. bytes=-500
      const suffixLength = parseInt(endStr, 10);
      if (isNaN(suffixLength) || suffixLength <= 0 || fileSize === 0) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${fileSize}`,
            'Accept-Ranges': 'bytes',
          },
        });
      }
      start = Math.max(0, fileSize - suffixLength);
      end = fileSize - 1;
    } else {
      start = parseInt(startStr, 10);
      end = endStr ? Math.min(parseInt(endStr, 10), fileSize - 1) : fileSize - 1;
    }

    if (
      isNaN(start) ||
      isNaN(end) ||
      start < 0 ||
      start >= fileSize ||
      end < start
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${fileSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const chunkSize = end - start + 1;
    const fileStream = fs.createReadStream(/*turbopackIgnore: true*/ filePath, { start, end });
    const webStream = Readable.toWeb(fileStream);

    return new NextResponse(webStream as unknown as BodyInit, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize.toString(),
        'Content-Type': contentType,
        'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      },
    });
  }

  const fileStream = fs.createReadStream(/*turbopackIgnore: true*/ filePath);
  const webStream = Readable.toWeb(fileStream);

  return new NextResponse(webStream as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': fileSize.toString(),
      'Accept-Ranges': 'bytes',
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
    },
  });
}
