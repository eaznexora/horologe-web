import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { SiteBanner } from '@/models/SiteBanner';
import { getBrandLogos } from '@/models/SiteSettings';
import { normalizeMediaUrl } from '@/lib/imageUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export const ALLOWED_BANNER_PAGES = [
  'home',
  'collections',
  'sell-your-luxury',
  'concierge',
  'auth',
  'insights',
  'about-us',
] as const;

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const page = (searchParams.get('page') || 'home').trim();

    if (!ALLOWED_BANNER_PAGES.includes(page as any)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid page parameter: "${page}". Allowed pages: ${ALLOWED_BANNER_PAGES.join(', ')}`,
        },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const banners = await SiteBanner.find({ page: page as any }).lean();

    const bannerMap: Record<
      string,
      { desktopUrl: string; mobileUrl: string; linkUrl: string; mediaType: 'image' | 'video'; isActive?: boolean }
    > = {};

    banners.forEach((item: any) => {
      bannerMap[item.slotKey] = {
        desktopUrl: normalizeMediaUrl(item.desktopUrl),
        mobileUrl: normalizeMediaUrl(item.mobileUrl),
        linkUrl: item.linkUrl || '',
        mediaType: item.mediaType || 'image',
        isActive: item.isActive !== false,
      };
    });

    const brandLogos = page === 'home' ? await getBrandLogos(false) : undefined;

    return NextResponse.json(
      {
        success: true,
        page,
        banners: bannerMap,
        ...(brandLogos ? { brandLogos } : {}),
      },
      {
        status: 200,
        headers: NO_CACHE_HEADERS,
      }
    );
  } catch (error: any) {
    console.error('Error fetching site banners:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch banners' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const {
      page = 'home',
      slotKey,
      desktopUrl = '',
      mobileUrl = '',
      linkUrl = '',
      mediaType = 'image',
      isActive = true,
    } = body;

    const trimmedPage = String(page).trim();
    const trimmedSlotKey = String(slotKey || '').trim();

    if (!trimmedSlotKey) {
      return NextResponse.json(
        { success: false, error: 'slotKey is required to save a banner' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (!ALLOWED_BANNER_PAGES.includes(trimmedPage as any)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid page: "${trimmedPage}". Allowed pages: ${ALLOWED_BANNER_PAGES.join(', ')}`,
        },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const updated = await SiteBanner.findOneAndUpdate(
      { page: trimmedPage as any, slotKey: trimmedSlotKey },
      {
        $set: {
          desktopUrl: String(desktopUrl ?? '').trim(),
          mobileUrl: String(mobileUrl ?? '').trim(),
          linkUrl: String(linkUrl ?? '').trim(),
          mediaType: mediaType === 'video' ? 'video' : 'image',
          isActive: Boolean(isActive !== false),
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json(
      {
        success: true,
        banner: updated,
        message: `Banner slot "${trimmedSlotKey}" on page "${trimmedPage}" saved successfully.`,
      },
      {
        status: 200,
        headers: NO_CACHE_HEADERS,
      }
    );
  } catch (error: any) {
    console.error('Error saving site banner:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save banner' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const page = (searchParams.get('page') || 'home').trim();
    const slotKey = searchParams.get('slotKey')?.trim();

    if (!slotKey) {
      return NextResponse.json(
        { success: false, error: 'slotKey is required to reset a banner' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (!ALLOWED_BANNER_PAGES.includes(page as any)) {
      return NextResponse.json(
        { success: false, error: `Invalid page parameter: ${page}` },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    await SiteBanner.findOneAndDelete({ page: page as any, slotKey });

    return NextResponse.json(
      {
        success: true,
        message: `Banner slot "${slotKey}" on page "${page}" reset to default`,
      },
      {
        status: 200,
        headers: NO_CACHE_HEADERS,
      }
    );
  } catch (error: any) {
    console.error('Error resetting site banner:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to reset banner' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
