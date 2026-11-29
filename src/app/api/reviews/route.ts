import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { verifyUserToken, SESSION_COOKIE_NAME } from '@/lib/auth';
import { Review } from '@/models/Review';
import { Timepiece } from '@/models/Timepiece';
import { User } from '@/models/User';
import { Order } from '@/models/Order';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks whether an authenticated user has purchased this timepiece
 * in any paid/confirmed/delivered order.
 */
async function checkUserIsVerifiedBuyer(
  user: { _id: mongoose.Types.ObjectId; email: string; phone?: string },
  timepiece: { _id: mongoose.Types.ObjectId; name: string }
): Promise<boolean> {
  const userCriteria: Array<Record<string, unknown>> = [{ userId: user._id }];
  if (user.email) {
    userCriteria.push({ 'customerSnapshot.email': user.email.toLowerCase() });
  }
  if (user.phone) {
    userCriteria.push({ 'customerSnapshot.phone': user.phone });
  }

  const order = await Order.findOne({
    $or: userCriteria,
    fulfillmentStatus: { $ne: 'Cancelled' },
    'paymentGateway.paymentStatus': { $ne: 'failed' },
    $and: [
      {
        $or: [
          { 'paymentGateway.paymentStatus': 'captured' },
          { fulfillmentStatus: { $in: ['Processing', 'Shipped', 'Delivered'] } },
        ],
      },
      {
        items: {
          $elemMatch: {
            $or: [
              { timepieceId: timepiece._id },
              { name: new RegExp(`^${escapeRegex(timepiece.name)}$`, 'i') },
            ],
          },
        },
      },
    ],
  }).lean();

  return Boolean(order);
}

// =========================================================================
// GET: Fetch all reviews and dynamic summary for a timepiece
// =========================================================================
export async function GET(request: Request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const timepieceIdParam = searchParams.get('timepieceId')?.trim();
    const slugParam = searchParams.get('slug')?.trim();

    if (!timepieceIdParam && !slugParam) {
      return NextResponse.json(
        { success: false, error: 'timepieceId or slug is required' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    // Resolve Timepiece document
    let resolvedTimepiece: any = null;
    if (timepieceIdParam && mongoose.Types.ObjectId.isValid(timepieceIdParam)) {
      resolvedTimepiece = await Timepiece.findById(timepieceIdParam).select('_id slug name').lean();
    }
    if (!resolvedTimepiece && slugParam) {
      resolvedTimepiece = await Timepiece.findOne({ slug: slugParam.toLowerCase() })
        .select('_id slug name')
        .lean();
    }

    // Build review query
    const reviewQuery: Record<string, unknown> = {};
    if (resolvedTimepiece) {
      reviewQuery.$or = [
        { timepieceId: resolvedTimepiece._id },
        { timepieceSlug: resolvedTimepiece.slug },
      ];
    } else if (timepieceIdParam && mongoose.Types.ObjectId.isValid(timepieceIdParam)) {
      reviewQuery.timepieceId = new mongoose.Types.ObjectId(timepieceIdParam);
    } else if (slugParam) {
      reviewQuery.timepieceSlug = slugParam.toLowerCase();
    }

    // Fetch all reviews sorted strictly by Verified Buyer first, then newest
    const reviews = await Review.find(reviewQuery)
      .sort({ isVerifiedBuyer: -1, createdAt: -1 })
      .lean();

    const totalCount = reviews.length;
    const verifiedCount = reviews.filter((r) => r.isVerifiedBuyer).length;
    const sumRatings = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const averageRating = totalCount > 0 ? Number((sumRatings / totalCount).toFixed(1)) : 0.0;

    // 5-Star distribution counts and percentages
    const starDistribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => r.rating === stars).length;
      const percent = totalCount > 0 ? Number(((count / totalCount) * 100).toFixed(1)) : 0;
      return {
        stars: `${stars} star`,
        starNum: stars,
        count,
        percent,
      };
    });

    // Check optional user session for active state
    let currentUser: {
      isLoggedIn: boolean;
      userId?: string;
      reviewerName?: string;
      isVerifiedBuyer: boolean;
      existingReview?: any;
    } = {
      isLoggedIn: false,
      isVerifiedBuyer: false,
      existingReview: null,
    };

    try {
      const cookieStore = await cookies();
      const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
      if (token) {
        const payload = await verifyUserToken(token);
        if (payload?.id) {
          const userDoc = await User.findById(payload.id).select('_id name email phone status').lean();
          if (userDoc && userDoc.status !== 'blocked') {
            let isVerifiedBuyer = false;
            if (resolvedTimepiece) {
              isVerifiedBuyer = await checkUserIsVerifiedBuyer(userDoc as any, resolvedTimepiece);
            }

            const existingReview = reviews.find(
              (r) => String(r.userId) === String(userDoc._id)
            );

            currentUser = {
              isLoggedIn: true,
              userId: String(userDoc._id),
              reviewerName: userDoc.name,
              isVerifiedBuyer,
              existingReview: existingReview || null,
            };
          }
        }
      }
    } catch {
      // Session extraction failure does not block reviews fetch
    }

    return NextResponse.json(
      {
        success: true,
        summary: {
          totalCount,
          verifiedCount,
          averageRating,
          starDistribution,
        },
        reviews,
        currentUser,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch reviews';
    console.error('[API_REVIEWS_GET_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

// =========================================================================
// POST: Authenticated collector review submission
// =========================================================================
export async function POST(request: Request) {
  try {
    await connectToDatabase();

    // 1. Session verification
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in to submit a review.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    const payload = await verifyUserToken(token);
    if (!payload?.id) {
      return NextResponse.json(
        { success: false, error: 'Session expired. Please sign in again.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    const user = await User.findById(payload.id).select('_id name email phone status').lean();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Collector account not found.' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    if (user.status === 'blocked') {
      return NextResponse.json(
        { success: false, error: 'Collector vault privileges are currently suspended.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      );
    }

    // 2. Parse & Validate request payload
    const body = await request.json();
    const {
      timepieceId,
      timepieceSlug,
      rating,
      comment,
      conditionRating = 'Excellent',
      deliveryRating = 'On Time',
      experienceRating = 'Exceptional',
    } = body;

    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return NextResponse.json(
        { success: false, error: 'Please select a valid rating between 1 and 5 stars.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const trimmedComment = typeof comment === 'string' ? comment.trim() : '';
    if (!trimmedComment) {
      return NextResponse.json(
        { success: false, error: 'Please enter your review comments.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    if (trimmedComment.length > 1200) {
      return NextResponse.json(
        { success: false, error: 'Review comments cannot exceed 1200 characters.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    // 3. Resolve Timepiece
    let timepiece: any = null;
    if (timepieceId && mongoose.Types.ObjectId.isValid(timepieceId)) {
      timepiece = await Timepiece.findById(timepieceId).select('_id slug name').lean();
    }
    if (!timepiece && timepieceSlug) {
      timepiece = await Timepiece.findOne({ slug: String(timepieceSlug).toLowerCase() })
        .select('_id slug name')
        .lean();
    }

    if (!timepiece) {
      return NextResponse.json(
        { success: false, error: 'Timepiece reference could not be located.' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    // 4. Verify Buyer Purchase Status
    const isVerifiedBuyer = await checkUserIsVerifiedBuyer(user as any, timepiece);

    // 5. Upsert Review (Compound Unique Index: timepieceId + userId)
    const updatedReview = await Review.findOneAndUpdate(
      { timepieceId: timepiece._id, userId: user._id },
      {
        timepieceId: timepiece._id,
        timepieceSlug: timepiece.slug,
        userId: user._id,
        reviewerName: user.name,
        rating: numRating,
        comment: trimmedComment,
        conditionRating: String(conditionRating || 'Excellent').trim(),
        deliveryRating: String(deliveryRating || 'On Time').trim(),
        experienceRating: String(experienceRating || 'Exceptional').trim(),
        isVerifiedBuyer,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Review successfully submitted.',
        review: updatedReview,
        isVerifiedBuyer,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to submit review';
    console.error('[API_REVIEWS_POST_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
