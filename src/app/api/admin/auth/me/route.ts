import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AdminUser, ensureSuperAdminSeeded } from '@/models/AdminUser';
import {
  ADMIN_COOKIE_NAME,
  verifyAdminToken,
  getAdminCookieConfig,
} from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthenticated' },
        { status: 401 }
      );
    }

    const payload = await verifyAdminToken(token);
    if (!payload || !payload.id) {
      const response = NextResponse.json(
        { success: false, error: 'Invalid or expired session token.' },
        { status: 401 }
      );
      response.cookies.set(ADMIN_COOKIE_NAME, '', { maxAge: 0, path: '/' });
      return response;
    }

    await connectToDatabase();
    await ensureSuperAdminSeeded();

    const user = await AdminUser.findById(payload.id).select('-passwordHash').lean();
    if (!user || user.isActive === false) {
      const response = NextResponse.json(
        { success: false, error: 'Administrative access revoked or suspended.' },
        { status: 401 }
      );
      response.cookies.set(ADMIN_COOKIE_NAME, '', { maxAge: 0, path: '/' });
      return response;
    }

    return NextResponse.json({
      success: true,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions || [],
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Admin Me Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to authenticate admin session.' },
      { status: 500 }
    );
  }
}

