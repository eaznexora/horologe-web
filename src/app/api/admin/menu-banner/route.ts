import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { NavigationMenuBanner } from '@/models/NavigationMenuBanner';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

// GET: Retrieve the single navigation menu banner
export async function GET() {
  try {
    await connectToDatabase();

    const banner = await NavigationMenuBanner.findOne({ key: 'navigation-menu' }).lean();

    return NextResponse.json(
      {
        success: true,
        banner: banner || {
          key: 'navigation-menu',
          imageUrl: '',
          linkUrl: '',
          caption: '',
          updatedAt: new Date(),
        },
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API_MENU_BANNER_GET_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch navigation menu banner' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// POST: Save or update the single navigation menu banner
export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { imageUrl = '', linkUrl = '', caption = '' } = body;

    const banner = await NavigationMenuBanner.findOneAndUpdate(
      { key: 'navigation-menu' },
      {
        key: 'navigation-menu',
        imageUrl: typeof imageUrl === 'string' ? imageUrl.trim() : '',
        linkUrl: typeof linkUrl === 'string' ? linkUrl.trim() : '',
        caption: typeof caption === 'string' ? caption.trim() : '',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: banner.imageUrl
          ? 'Navigation menu banner saved and published successfully.'
          : 'Navigation menu banner reset to default editorial vault card.',
        banner,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API_MENU_BANNER_POST_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save navigation menu banner' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// DELETE: Reset the banner to default
export async function DELETE() {
  try {
    await connectToDatabase();

    const banner = await NavigationMenuBanner.findOneAndUpdate(
      { key: 'navigation-menu' },
      {
        key: 'navigation-menu',
        imageUrl: '',
        linkUrl: '',
        caption: '',
      },
      { upsert: true, new: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Navigation menu banner reset to default editorial vault card.',
        banner,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API_MENU_BANNER_DELETE_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to reset navigation menu banner' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
