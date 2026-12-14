import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { connectToDatabase } from '@/lib/mongodb';
import { Timepiece } from '@/models/Timepiece';
import { normalizeMediaUrl, normalizeProductImageUrl } from '@/lib/imageUrl';

export const dynamic = 'force-dynamic';

const MAX_OG_BYTES = 195 * 1024; // Guarantee under 200 KB for WhatsApp / social crawlers
const OG_CANVAS_BG = { r: 246, g: 241, b: 234, alpha: 1 }; // Warm ivory #F6F1EA

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveLocalDiskPath(assetUrl: string): string | null {
  const cleanUrl = assetUrl.split('?')[0].split('#')[0];
  let decoded = cleanUrl;
  try {
    decoded = decodeURIComponent(cleanUrl);
  } catch {
    decoded = cleanUrl;
  }

  const normalized = normalizeMediaUrl(decoded, '');
  const relative = normalized.replace(/^\/+/, '');
  const candidates: string[] = [];

  if (relative) {
    candidates.push(path.join(process.cwd(), 'public', relative));
  }
  const baseName = path.basename(relative || decoded);
  if (baseName) {
    candidates.push(
      path.join(process.cwd(), 'public', 'uploads', 'products', baseName),
      path.join(process.cwd(), 'public', 'uploads', baseName),
      path.join(process.cwd(), 'public', 'assets', baseName),
      path.join(process.cwd(), 'public', baseName)
    );
  }

  for (const cand of candidates) {
    try {
      if (
        fs.existsSync(/*turbopackIgnore: true*/ cand) &&
        fs.statSync(/*turbopackIgnore: true*/ cand).isFile()
      ) {
        return cand;
      }
    } catch {
      // Try next candidate
    }
  }

  return null;
}

async function loadImageBufferForTimepiece(rawImage?: string): Promise<Buffer | null> {
  const trimmed = (rawImage || '').trim();
  if (!trimmed || trimmed === '/logo.png' || trimmed === 'logo.png') {
    return null;
  }

  if (trimmed.startsWith('data:image/')) {
    const match = /^data:image\/[a-zA-Z0-9.+-]+;base64,([\s\S]+)$/i.exec(trimmed);
    if (match?.[1]) {
      return Buffer.from(match[1], 'base64');
    }
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(trimmed, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const arr = await res.arrayBuffer();
        return Buffer.from(arr);
      }
    } catch {
      return null;
    }
    return null;
  }

  const normalizedProductUrl = normalizeProductImageUrl(trimmed);
  const diskPath =
    resolveLocalDiskPath(normalizedProductUrl) || resolveLocalDiskPath(trimmed);
  if (diskPath) {
    return fs.promises.readFile(/*turbopackIgnore: true*/ diskPath);
  }

  return null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    let decodedSlug = slug;
    try {
      decodedSlug = decodeURIComponent(slug);
    } catch {
      decodedSlug = slug;
    }
    const cleanSlug = decodedSlug.trim().toLowerCase();

    let sourceBuffer: Buffer | null = null;

    if (cleanSlug) {
      await connectToDatabase();
      const watch: any =
        (await Timepiece.findOne({ slug: cleanSlug }).select('images').lean()) ||
        (await Timepiece.findOne({
          slug: { $regex: new RegExp(`^${escapeRegex(cleanSlug)}$`, 'i') },
        })
          .select('images')
          .lean());

      if (watch && Array.isArray(watch.images) && watch.images.length > 0) {
        for (const candidate of watch.images) {
          sourceBuffer = await loadImageBufferForTimepiece(candidate);
          if (sourceBuffer) break;
        }
      }
    }

    if (!sourceBuffer) {
      const fallbackPath = path.join(process.cwd(), 'public', 'logo.png');
      if (fs.existsSync(/*turbopackIgnore: true*/ fallbackPath)) {
        sourceBuffer = await fs.promises.readFile(/*turbopackIgnore: true*/ fallbackPath);
      }
    }

    if (!sourceBuffer) {
      return new NextResponse('OG image unavailable', { status: 404 });
    }

    const basePipeline = sharp(sourceBuffer)
      .rotate()
      .flatten({ background: OG_CANVAS_BG })
      .resize(1000, 1000, {
        fit: 'contain',
        background: OG_CANVAS_BG,
      });

    let jpegBuffer = await basePipeline
      .clone()
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    if (jpegBuffer.byteLength > MAX_OG_BYTES) {
      jpegBuffer = await basePipeline
        .clone()
        .jpeg({ quality: 68, mozjpeg: true })
        .toBuffer();
    }

    if (jpegBuffer.byteLength > MAX_OG_BYTES) {
      jpegBuffer = await sharp(sourceBuffer)
        .rotate()
        .flatten({ background: OG_CANVAS_BG })
        .resize(800, 800, {
          fit: 'contain',
          background: OG_CANVAS_BG,
        })
        .jpeg({ quality: 65, mozjpeg: true })
        .toBuffer();
    }

    return new NextResponse(new Uint8Array(jpegBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Length': String(jpegBuffer.byteLength),
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch (error) {
    console.error('[API_OG_TIMEPIECE_ERROR]:', error);
    return new NextResponse('Failed to render OG image', { status: 500 });
  }
}
