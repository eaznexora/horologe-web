import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongodb';
import { AdminUser, ALL_ADMIN_SECTIONS } from '@/models/AdminUser';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function authenticateSuperAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await verifyAdminToken(token);
  if (!session || session.role !== 'super_admin') return null;
  return session;
}

export async function GET(req: NextRequest) {
  try {
    const session = await authenticateSuperAdmin(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Super Admin access required.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const team = await AdminUser.find().select('-passwordHash').sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      success: true,
      team,
    });
  } catch (error: any) {
    console.error('Fetch Team Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve team.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await authenticateSuperAdmin(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Super Admin access required.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const body = await req.json().catch(() => ({}));
    const { name, email, password, permissions = [] } = body;

    const trimmedName = String(name || '').trim();
    const trimmedEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '').trim();

    if (!trimmedName || !trimmedEmail || !cleanPassword) {
      return NextResponse.json(
        { success: false, error: 'Full name, email, and password are required.' },
        { status: 400 }
      );
    }

    if (cleanPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters in length.' },
        { status: 400 }
      );
    }

    const existing = await AdminUser.findOne({ email: trimmedEmail });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'An admin account with this email already exists.' },
        { status: 409 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(cleanPassword, salt);

    // Filter valid permissions
    const validPermissions = Array.isArray(permissions)
      ? permissions.filter((p: string) => ALL_ADMIN_SECTIONS.includes(p as any))
      : ['dashboard'];

    const newAdmin = await AdminUser.create({
      name: trimmedName,
      email: trimmedEmail,
      passwordHash,
      role: 'staff_admin',
      permissions: validPermissions.length > 0 ? validPermissions : ['dashboard'],
      isActive: true,
    });

    return NextResponse.json({
      success: true,
      message: `Staff Administrator "${trimmedName}" created successfully.`,
      admin: {
        id: String(newAdmin._id),
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role,
        permissions: newAdmin.permissions,
        isActive: newAdmin.isActive,
        createdAt: newAdmin.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Create Admin Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create admin.' },
      { status: 500 }
    );
  }
}

