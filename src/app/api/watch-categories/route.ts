import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { WatchCategory } from '@/models/WatchCategory';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

const SEED_WATCH_CATEGORIES = [
  { name: 'Rolex', slug: 'rolex', rank: 1, status: 'active' },
  { name: 'Audemars Piguet', slug: 'audemars-piguet', rank: 2, status: 'active' },
  { name: 'Patek Philippe', slug: 'patek-philippe', rank: 3, status: 'active' },
  { name: 'Cartier', slug: 'cartier', rank: 4, status: 'active' },
  { name: 'Franck Muller', slug: 'franck-muller', rank: 5, status: 'active' },
  { name: 'Omega', slug: 'omega', rank: 6, status: 'active' },
  { name: 'Bvlgari', slug: 'bvlgari', rank: 7, status: 'active' },
  { name: 'Breitling', slug: 'breitling', rank: 8, status: 'active' },
  { name: 'Hublot', slug: 'hublot', rank: 9, status: 'active' },
  { name: 'Panerai', slug: 'panerai', rank: 10, status: 'active' },
  { name: 'IWC', slug: 'iwc', rank: 11, status: 'active' },
  { name: 'Jaeger-LeCoultre', slug: 'jaeger-lecoultre', rank: 12, status: 'active' },
  { name: 'Tudor', slug: 'tudor', rank: 13, status: 'active' },
  { name: 'Vacheron Constantin', slug: 'vacheron-constantin', rank: 14, status: 'active' },
  { name: 'Chopard', slug: 'chopard', rank: 15, status: 'active' },
  { name: 'Tag Heuer', slug: 'tag-heuer', rank: 16, status: 'active' },
  { name: 'Ulysse Nardin', slug: 'ulysse-nardin', rank: 17, status: 'active' },
  { name: 'Corum', slug: 'corum', rank: 18, status: 'active' },
  { name: 'Zenith', slug: 'zenith', rank: 19, status: 'active' },
  { name: 'Piaget', slug: 'piaget', rank: 20, status: 'active' },
  { name: 'Casio', slug: 'casio', rank: 21, status: 'active' },
  { name: 'Eaz Nexora', slug: 'eaz-nexora', rank: 22, status: 'active' },
];

// GET: Public read-only access to active watch categories/brands for catalog filter pills
export async function GET() {
  try {
    await connectToDatabase();

    const count = await WatchCategory.countDocuments();
    if (count === 0) {
      await WatchCategory.insertMany(SEED_WATCH_CATEGORIES);
    }

    const categories = await WatchCategory.find({ status: 'active' })
      .sort({ rank: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      categories: categories.length > 0 ? categories : SEED_WATCH_CATEGORIES,
    });
  } catch (error: any) {
    console.error('[API_WATCH_CATEGORIES_PUBLIC_GET_ERROR]:', error);
    return NextResponse.json({
      success: true,
      categories: SEED_WATCH_CATEGORIES,
    });
  }
}
