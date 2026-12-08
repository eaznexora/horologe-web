import { SignJWT, jwtVerify } from 'jose';
import type { AdminRole } from '@/models/AdminUser';

export const ADMIN_COOKIE_NAME = 'horologe_admin_session';

export interface AdminJWTPayload {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  permissions: string[];
}

const JWT_SECRET = new TextEncoder().encode(
  process.env.ADMIN_JWT_SECRET ||
    process.env.JWT_SECRET ||
    'horologe_executive_enclave_admin_secret_key_2026_super_secure'
);

export async function signAdminToken(payload: AdminJWTPayload): Promise<string> {
  return new SignJWT({
    id: payload.id,
    name: payload.name,
    email: payload.email,
    role: payload.role,
    permissions: payload.permissions,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifyAdminToken(token: string): Promise<AdminJWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (!payload || !payload.id) return null;
    return {
      id: String(payload.id),
      name: String(payload.name || ''),
      email: String(payload.email || ''),
      role: (payload.role as AdminRole) || 'staff_admin',
      permissions: Array.isArray(payload.permissions)
        ? (payload.permissions as string[])
        : [],
    };
  } catch {
    return null;
  }
}

export function getAdminCookieConfig(isHttps: boolean = false) {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    secure: isHttps,
  };
}

/**
 * Maps an admin URL pathname to its required permission section key.
 */
export function getRequiredPermissionForPath(pathname: string): string | null {
  if (pathname === '/admin' || pathname === '/admin/' || pathname.startsWith('/admin/analytics')) {
    return 'dashboard';
  }
  if (pathname.startsWith('/admin/products')) return 'products';
  if (pathname.startsWith('/admin/categories')) return 'categories';
  if (pathname.startsWith('/admin/orders')) return 'orders';
  if (pathname.startsWith('/admin/users')) return 'users';
  if (pathname.startsWith('/admin/cart-activity')) return 'cart-activity';
  if (pathname.startsWith('/admin/inquiries')) return 'inquiries';
  if (pathname.startsWith('/admin/insights')) return 'insights';
  if (pathname.startsWith('/admin/banners')) return 'banners';
  if (pathname.startsWith('/admin/notifications')) return 'notifications';
  if (pathname.startsWith('/admin/settings')) return 'settings';

  return null;
}

/**
 * Returns the primary route for a given section key.
 */
export function getRouteForSection(section: string): string {
  switch (section) {
    case 'dashboard':
      return '/admin';
    case 'products':
      return '/admin/products';
    case 'categories':
      return '/admin/categories';
    case 'orders':
      return '/admin/orders';
    case 'users':
      return '/admin/users';
    case 'cart-activity':
      return '/admin/cart-activity';
    case 'inquiries':
      return '/admin/inquiries';
    case 'insights':
      return '/admin/insights';
    case 'banners':
      return '/admin/banners';
    case 'notifications':
      return '/admin/notifications';
    case 'settings':
      return '/admin/settings';
    default:
      return '/admin';
  }
}

