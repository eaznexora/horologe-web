import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongodb';
import { AdminUser, ALL_ADMIN_SECTIONS } from '@/models/AdminUser';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

async function authenticateSuperAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await verifyAdminToken(token);
  if (!session || session.role !== 'super_admin') return null;
  return session;
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await authenticateSuperAdmin(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Super Admin access required.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    await connectToDatabase();

    const targetUser = await AdminUser.findById(id);
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'Administrator account not found.' },
        { status: 404 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { name, email, password, permissions, isActive } = body;

    // 1. Update Name
    if (name && typeof name === 'string') {
      targetUser.name = name.trim();
    }

    // 2. Update Email
    if (email && typeof email === 'string') {
      const trimmedEmail = email.trim().toLowerCase();
      if (trimmedEmail !== targetUser.email) {
        const existing = await AdminUser.findOne({
          email: trimmedEmail,
          _id: { $ne: targetUser._id },
        });
        if (existing) {
          return NextResponse.json(
            { success: false, error: 'Email already assigned to another administrator.' },
            { status: 409 }
          );
        }
        targetUser.email = trimmedEmail;
      }
    }

    // 3. Update Password (reset)
    if (password && typeof password === 'string' && password.trim()) {
      if (password.trim().length < 6) {
        return NextResponse.json(
          { success: false, error: 'Password must be at least 6 characters in length.' },
          { status: 400 }
        );
      }
      const salt = await bcrypt.genSalt(10);
      targetUser.passwordHash = await bcrypt.hash(password.trim(), salt);
    }

    // 4. Update Permissions (only for staff_admin)
    if (Array.isArray(permissions) && targetUser.role === 'staff_admin') {
      const valid = permissions.filter((p: string) =>
        ALL_ADMIN_SECTIONS.includes(p as any)
      );
      targetUser.permissions = valid.length > 0 ? valid : ['dashboard'];
    }

    // 5. Update Active status (prevent deactivating super admin)
    if (typeof isActive === 'boolean') {
      if (targetUser.role === 'super_admin' && !isActive) {
        return NextResponse.json(
          { success: false, error: 'Cannot deactivate the primary super administrator.' },
          { status: 400 }
        );
      }
      targetUser.isActive = isActive;
    }

    await targetUser.save();

    return NextResponse.json({
      success: true,
      message: `Administrator "${targetUser.name}" updated successfully.`,
      admin: {
        id: String(targetUser._id),
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        permissions: targetUser.permissions,
        isActive: targetUser.isActive,
      },
    });
  } catch (error: any) {
    console.error('Update Admin Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update administrator.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await authenticateSuperAdmin(req);
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Super Admin access required.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    await connectToDatabase();

    const targetUser = await AdminUser.findById(id);
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: 'Administrator account not found.' },
        { status: 404 }
      );
    }

    if (targetUser.role === 'super_admin') {
      return NextResponse.json(
        { success: false, error: 'The primary super administrator cannot be deleted.' },
        { status: 403 }
      );
    }

    await AdminUser.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: `Staff Administrator "${targetUser.name}" was permanently removed.`,
    });
  } catch (error: any) {
    console.error('Delete Admin Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete administrator.' },
      { status: 500 }
    );
  }
}

