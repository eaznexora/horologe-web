import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Timepiece } from '@/models/Timepiece';
import { Category } from '@/models/Category';
import { WatchCategory } from '@/models/WatchCategory';
import { normalizeProductImageUrl } from '@/lib/imageUrl';
import { persistProductImageIfDataUri } from '@/lib/productMedia';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await connectToDatabase();
    void Category;
    void WatchCategory;
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json({ success: false, error: 'Slug is required' }, { status: 400 });
    }

    const timepiece: any = await Timepiece.findOne({ slug: slug.toLowerCase() })
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .populate('watchCategory', 'name slug')
      .lean();

    if (!timepiece) {
      return NextResponse.json(
        { success: false, message: 'Timepiece not found' },
        { status: 404 }
      );
    }

    const rawImages: string[] = Array.isArray(timepiece.images) ? timepiece.images : [];
    const hasLegacyDataUri = rawImages.some(
      (img) => typeof img === 'string' && img.trim().startsWith('data:image/')
    );

    let updatedImages = rawImages;
    if (hasLegacyDataUri) {
      updatedImages = await Promise.all(
        rawImages.map((img) => persistProductImageIfDataUri(img))
      );
      await Timepiece.updateOne(
        { _id: timepiece._id },
        { $set: { images: updatedImages } }
      );
    }

    timepiece.images = updatedImages.map((img) => normalizeProductImageUrl(img));

    return NextResponse.json({ success: true, timepiece }, { status: 200 });
  } catch (error: any) {
    console.error('Error in GET /api/timepiece/[slug]:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
