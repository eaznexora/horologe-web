import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AdminUser } from '@/models/AdminUser';
import {
  ADMIN_COOKIE_NAME,
  verifyAdminToken,
  signAdminToken,
  getAdminCookieConfig,
} from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: 'Unauthenticated.' }, { status: 401 });
    }

    const session = await verifyAdminToken(token);
    if (!session || !session.id) {
      return NextResponse.json({ success: false, error: 'Session expired.' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await req.json().catch(() => ({}));
    const { name } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Valid display name is required.' },
        { status: 400 }
      );
    }

    const user = await AdminUser.findById(session.id);
    if (!user || user.isActive === false) {
      return NextResponse.json({ success: false, error: 'Account not found or inactive.' }, { status: 403 });
    }

    // Only update name (ignore/reject any email or password modification attempts)
    user.name = name.trim();
    await user.save();

    // Re-issue JWT session with updated credentials
    const freshToken = await signAdminToken({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: user.permissions || [],
    });

    const isHttps =
      process.env.NODE_ENV === 'production' &&
      (req.headers.get('x-forwarded-proto') === 'https' ||
        req.nextUrl.protocol === 'https:');

    const cookieConfig = getAdminCookieConfig(isHttps);

    const response = NextResponse.json({
      success: true,
      message: 'Display name updated successfully.',
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions || [],
      },
    });

    response.cookies.set(ADMIN_COOKIE_NAME, freshToken, cookieConfig);

    return response;
  } catch (error: any) {
    console.error('Update Credentials Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update display name.' },
      { status: 500 }
    );
  }
}

