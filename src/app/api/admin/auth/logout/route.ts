import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, getAdminCookieConfig } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const isHttps =
      process.env.NODE_ENV === 'production' &&
      (req.headers.get('x-forwarded-proto') === 'https' ||
        req.nextUrl.protocol === 'https:');

    const cookieConfig = {
      ...getAdminCookieConfig(isHttps),
      maxAge: 0,
    };

    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully.',
    });

    response.cookies.set(ADMIN_COOKIE_NAME, '', cookieConfig);

    return response;
  } catch (error: any) {
    console.error('Admin Logout Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to terminate session.' },
      { status: 500 }
    );
  }
}

