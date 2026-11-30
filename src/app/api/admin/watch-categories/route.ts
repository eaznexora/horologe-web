import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { WatchCategory } from '@/models/WatchCategory';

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

// GET: Returns active categories ordered by rank (or all if ?admin=true)
export async function GET(req: Request) {
  try {
    await connectToDatabase();

    // Auto-seed initial watch categories if collection is empty
    const count = await WatchCategory.countDocuments();
    if (count === 0) {
      await WatchCategory.insertMany(SEED_WATCH_CATEGORIES);
    }

    const { searchParams } = new URL(req.url);
    const isAdmin = searchParams.get('admin') === 'true' || searchParams.get('all') === 'true';

    const filter: any = isAdmin ? {} : { status: 'active' };
    const categories = await WatchCategory.find(filter).sort({ rank: 1, createdAt: 1 }).lean();

    return NextResponse.json({ success: true, categories });
  } catch (error: any) {
    console.error('Error fetching watch categories:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch watch categories' },
      { status: 500 }
    );
  }
}

// POST: Creates new watch category with auto-slug
export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { name, rank } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ success: false, error: 'Category name is required' }, { status: 400 });
    }

    const baseSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');

    const existing = await WatchCategory.findOne({ slug: baseSlug });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const newCategory = await WatchCategory.create({
      name: name.trim(),
      slug,
      rank: isNaN(Number(rank)) ? 0 : Math.max(0, Number(rank)),
      status: 'active',
    });

    return NextResponse.json({ success: true, category: newCategory }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating watch category:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH: Update rank, status, or name
export async function PATCH(req: Request) {
  try {
    await connectToDatabase();
    const { id, rank, status, name } = await req.json();

    if (!id) {
      return NextResponse.json({ success: false, error: 'Category ID required' }, { status: 400 });
    }

    const updateData: any = {};
    if (typeof rank === 'number') updateData.rank = Math.max(0, rank);
    if (status) updateData.status = status;
    if (name) updateData.name = name.trim();

    const updated = await WatchCategory.findByIdAndUpdate(id, updateData, { new: true });
    return NextResponse.json({ success: true, category: updated }, { status: 200 });
  } catch (error: any) {
    console.error('Error updating watch category:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Remove watch category
export async function DELETE(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Category ID required' }, { status: 400 });
    }

    await WatchCategory.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: 'Watch category removed' }, { status: 200 });
  } catch (error: any) {
    console.error('Error deleting watch category:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
