import mongoose, { Schema, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

export type AdminRole = 'super_admin' | 'staff_admin';

export const ALL_ADMIN_SECTIONS = [
  'dashboard',
  'products',
  'categories',
  'orders',
  'users',
  'cart-activity',
  'inquiries',
  'insights',
  'banners',
  'notifications',
  'settings',
] as const;

export type AdminSectionKey = (typeof ALL_ADMIN_SECTIONS)[number];

export interface IAdminUser {
  _id?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  permissions: string[];
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const AdminUserSchema = new Schema<IAdminUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['super_admin', 'staff_admin'],
      default: 'staff_admin',
      index: true,
    },
    permissions: {
      type: [String],
      default: ['dashboard', 'orders', 'inquiries'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

if (mongoose.models.AdminUser) {
  delete mongoose.models.AdminUser;
}

export const AdminUser: Model<IAdminUser> =
  mongoose.model<IAdminUser>('AdminUser', AdminUserSchema);

/**
 * Auto-Seed Primary Super Admin if none exists.
 * If a super admin already exists (even with updated email/password),
 * this function preserves it and never overwrites.
 */
export async function ensureSuperAdminSeeded(): Promise<IAdminUser> {
  const existingSuperAdmin = await AdminUser.findOne({ role: 'super_admin' });
  if (existingSuperAdmin) {
    return existingSuperAdmin.toObject() as IAdminUser;
  }

  const defaultPassword = 'horologe.eaz@#';
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(defaultPassword, salt);

  const seeded = await AdminUser.create({
    name: 'Nafis Ansari',
    email: 'horologe.eaz@gmail.com',
    passwordHash,
    role: 'super_admin',
    permissions: [...ALL_ADMIN_SECTIONS],
    isActive: true,
  });

  return seeded.toObject() as IAdminUser;
}

