import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Category } from '@/models/Category';
import { ensureDefaultCategories } from '@/lib/seedCategories';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

// GET: Public read-only access to category tree for storefront navigation and filters
export async function GET() {
  try {
    await connectToDatabase();
    await ensureDefaultCategories();

    const categories = await Category.find({ status: 'active' })
      .sort({ rank: 1, createdAt: 1 })
      .lean();

    const parents = categories.filter((c: any) => !c.parentId);
    const structured = parents.map((parent: any) => ({
      ...parent,
      subcategories: categories.filter(
        (sub: any) => String(sub.parentId) === String(parent._id)
      ),
    }));

    return NextResponse.json({
      success: true,
      categories: structured,
      flat: categories,
    });
  } catch (error: any) {
    console.error('[API_CATEGORIES_PUBLIC_GET_ERROR]:', error);
    return NextResponse.json({
      success: true,
      categories: [],
      flat: [],
    });
  }
}
