import { NextRequest, NextResponse } from 'next/server';
import { SEARCH_QUICK_TAGS, searchTimepieces } from '@/lib/searchTimepieces';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();
    const limitParam = parseInt(searchParams.get('limit') || '8', 10);
    const limit = Math.max(1, Math.min(24, isNaN(limitParam) ? 8 : limitParam));

    const payload = await searchTimepieces(q, limit);

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
      },
    });
  } catch (error: unknown) {
    console.error('[API_SEARCH_GET_ERROR]:', error);
    return NextResponse.json(
      {
        success: false,
        query: '',
        isFallback: true,
        results: [],
        totalMatches: 0,
        curated: [],
        fallbackResults: [],
        quickTags: SEARCH_QUICK_TAGS,
        error: 'Search index temporarily unavailable.',
      },
      { status: 500 }
    );
  }
}
