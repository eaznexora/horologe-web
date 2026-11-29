import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongodb';
import { AdminUser, ensureSuperAdminSeeded } from '@/models/AdminUser';
import { signAdminToken, getAdminCookieConfig, ADMIN_COOKIE_NAME } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    // 1. Ensure the default super admin is seeded if database is fresh
    await ensureSuperAdminSeeded();

    const body = await req.json().catch(() => ({}));
    const { email, password } = body;

    const trimmedEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    if (!trimmedEmail || !cleanPassword) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    // 2. Locate admin user
    const user = await AdminUser.findOne({ email: trimmedEmail });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials. Access restricted.' },
        { status: 401 }
      );
    }

    // 3. Check active status
    if (user.isActive === false) {
      return NextResponse.json(
        {
          success: false,
          error: 'Your administrative account has been deactivated. Contact the Super Administrator.',
        },
        { status: 403 }
      );
    }

    // 4. Verify password
    const isMatch = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials. Access restricted.' },
        { status: 401 }
      );
    }

    // 5. Update last login
    user.lastLoginAt = new Date();
    await user.save();

    // 6. Sign JWT
    const token = await signAdminToken({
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
      message: 'Authentication successful. Welcome to the Executive Portal.',
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions || [],
      },
    });

    response.cookies.set(ADMIN_COOKIE_NAME, token, cookieConfig);

    return response;
  } catch (error: any) {
    console.error('Admin Login Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal authentication error.' },
      { status: 500 }
    );
  }
}

