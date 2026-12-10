import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { NavigationMenuBanner } from '@/models/NavigationMenuBanner';
import { normalizeMediaUrl } from '@/lib/imageUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// GET: Public storefront access to the single navigation menu banner
export async function GET() {
  try {
    await connectToDatabase();

    const banner: any = await NavigationMenuBanner.findOne({ key: 'navigation-menu' }).lean();

    const normalizedBanner = banner
      ? {
          ...banner,
          imageUrl: normalizeMediaUrl(banner.imageUrl),
        }
      : {
          key: 'navigation-menu',
          imageUrl: '',
          linkUrl: '',
          caption: '',
          updatedAt: new Date(),
        };

    return NextResponse.json(
      {
        success: true,
        banner: normalizedBanner,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API_PUBLIC_MENU_BANNER_GET_ERROR]:', error);
    return NextResponse.json(
      {
        success: true,
        banner: {
          key: 'navigation-menu',
          imageUrl: '',
          linkUrl: '',
          caption: '',
          updatedAt: new Date(),
        },
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  }
}
