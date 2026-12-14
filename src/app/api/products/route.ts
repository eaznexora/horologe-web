import { NextRequest, NextResponse } from 'next/server';
import { fetchCatalogProducts, normalizeProductImageUrl } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '12', 10);
    const category = searchParams.get('category') || undefined;
    const sub = searchParams.get('sub') || searchParams.get('subCategory') || undefined;
    const brand = searchParams.get('brand') || searchParams.get('watchCategory') || undefined;
    const status = searchParams.get('status') || undefined;
    const sort = searchParams.get('sort') || undefined;
    const search = searchParams.get('search') || searchParams.get('q') || undefined;

    const result = await fetchCatalogProducts({
      page,
      limit,
      category,
      sub,
      brand,
      status,
      sort,
      search,
    });

    const sanitizedProducts = (result.products || []).map((p) => ({
      ...p,
      image: normalizeProductImageUrl(p.image),
    }));

    return NextResponse.json({
      success: true,
      products: sanitizedProducts,
      items: sanitizedProducts,
      total: result.totalCount,
      totalCount: result.totalCount,
      page: result.page,
      totalPages: result.totalPages,
      hasMore: result.hasMore,
      nextPage: result.hasMore ? result.page + 1 : null,
    });
  } catch (error: any) {
    console.error('[API_PRODUCTS_GET_ERROR]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to retrieve catalog timepieces',
        products: [],
        items: [],
        total: 0,
        totalCount: 0,
        page: 1,
        totalPages: 1,
        hasMore: false,
        nextPage: null,
      },
      { status: 500 }
    );
  }
}
