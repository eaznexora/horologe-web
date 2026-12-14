import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { SiteSettings, getBrandLogos, getSiteSettings } from '@/models/SiteSettings';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';
import { DEFAULT_BRAND_LOGOS, normalizeBrandLogosList } from '@/lib/brandLogos';
import { normalizeMediaUrl } from '@/lib/imageUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

async function requireAdminSession(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifyAdminToken(token);
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized admin session.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    await connectToDatabase();
    const brandLogos = await getBrandLogos(false);

    return NextResponse.json(
      { success: true, brandLogos },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error fetching brand logos:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch brand logos.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized admin session.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    await connectToDatabase();
    await getSiteSettings(); // Ensures global doc + initial seed exist

    const body = await req.json().catch(() => ({}));

    if (body?.action === 'reset') {
      const updated = await SiteSettings.findOneAndUpdate(
        { key: 'global' },
        {
          $set: {
            brandLogos: DEFAULT_BRAND_LOGOS.map((item) => ({ ...item })),
            brandLogosSeeded: true,
          },
        },
        { new: true }
      );

      revalidatePath('/');
      return NextResponse.json(
        {
          success: true,
          brandLogos: normalizeBrandLogosList(updated?.brandLogos),
          message: 'Brand logos reset to default maison collection.',
        },
        { status: 200, headers: NO_CACHE_HEADERS }
      );
    }

    const name = String(body?.name || '').trim();
    const imageUrl = normalizeMediaUrl(body?.imageUrl);
    const isActive = body?.isActive !== false;

    if (!name || !imageUrl) {
      return NextResponse.json(
        { success: false, error: 'Both brand name and logo image URL are required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const settingsDoc = await SiteSettings.findOne({ key: 'global' });
    if (!settingsDoc) {
      return NextResponse.json(
        { success: false, error: 'Global site settings document not found.' },
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }

    const existing = Array.isArray(settingsDoc.brandLogos) ? settingsDoc.brandLogos : [];
    const nextOrder = existing.length;

    settingsDoc.brandLogos = [
      ...existing,
      {
        name,
        imageUrl,
        order: nextOrder,
        isActive,
      },
    ];
    settingsDoc.brandLogosSeeded = true;
    await settingsDoc.save();

    revalidatePath('/');
    return NextResponse.json(
      {
        success: true,
        brandLogos: normalizeBrandLogosList(settingsDoc.brandLogos),
        message: `Added "${name}" to Homepage Brand Marquee.`,
      },
      { status: 201, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error adding brand logo:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to add brand logo.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized admin session.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    await connectToDatabase();
    await getSiteSettings();

    const body = await req.json().catch(() => ({}));
    const settingsDoc = await SiteSettings.findOne({ key: 'global' });
    if (!settingsDoc) {
      return NextResponse.json(
        { success: false, error: 'Global site settings document not found.' },
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }

    if (Array.isArray(body?.brandLogos)) {
      const sanitized = body.brandLogos
        .map((item: any, idx: number) => ({
          ...(item?._id ? { _id: item._id } : {}),
          name: String(item?.name || `Brand ${idx + 1}`).trim(),
          imageUrl: normalizeMediaUrl(item?.imageUrl),
          order: idx,
          isActive: item?.isActive !== false,
        }))
        .filter((item: any) => Boolean(item.imageUrl));

      settingsDoc.brandLogos = sanitized;
      settingsDoc.brandLogosSeeded = true;
      await settingsDoc.save();

      revalidatePath('/');
      return NextResponse.json(
        {
          success: true,
          brandLogos: normalizeBrandLogosList(settingsDoc.brandLogos),
          message: 'Brand marquee order and details saved.',
        },
        { status: 200, headers: NO_CACHE_HEADERS }
      );
    }

    const id = String(body?.id || body?._id || '').trim();
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Either brandLogos array or target logo id is required.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const currentList = Array.isArray(settingsDoc.brandLogos) ? settingsDoc.brandLogos : [];
    const target = currentList.find((item: any) => String(item._id) === id);
    if (!target) {
      return NextResponse.json(
        { success: false, error: 'Brand logo not found.' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      target.name = body.name.trim();
    }
    if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
      target.imageUrl = normalizeMediaUrl(body.imageUrl);
    }
    if (typeof body.isActive === 'boolean') {
      target.isActive = body.isActive;
    }
    if (typeof body.order === 'number' && Number.isFinite(body.order)) {
      target.order = body.order;
    }

    settingsDoc.brandLogosSeeded = true;
    await settingsDoc.save();

    revalidatePath('/');
    return NextResponse.json(
      {
        success: true,
        brandLogos: normalizeBrandLogosList(settingsDoc.brandLogos),
        message: `Updated "${target.name}".`,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error updating brand logos:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update brand logos.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized admin session.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    await connectToDatabase();
    await getSiteSettings();

    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get('id')?.trim();
    const body = idParam ? {} : await req.json().catch(() => ({}));
    const id = idParam || String(body?.id || '').trim();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Brand logo id is required to delete.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const settingsDoc = await SiteSettings.findOne({ key: 'global' });
    if (!settingsDoc) {
      return NextResponse.json(
        { success: false, error: 'Global site settings document not found.' },
        { status: 500, headers: NO_CACHE_HEADERS }
      );
    }

    const currentList = Array.isArray(settingsDoc.brandLogos) ? settingsDoc.brandLogos : [];
    const filtered = currentList
      .filter((item: any) => String(item._id) !== id)
      .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
      .map((item: any, idx: number) => ({
        _id: item._id,
        name: item.name,
        imageUrl: item.imageUrl,
        order: idx,
        isActive: item.isActive !== false,
      }));

    settingsDoc.brandLogos = filtered as any;
    settingsDoc.brandLogosSeeded = true;
    await settingsDoc.save();

    revalidatePath('/');
    return NextResponse.json(
      {
        success: true,
        brandLogos: normalizeBrandLogosList(settingsDoc.brandLogos),
        message: 'Brand logo removed from marquee.',
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error deleting brand logo:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete brand logo.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
