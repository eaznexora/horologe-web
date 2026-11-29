import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  verifyAdminToken,
  getRequiredPermissionForPath,
  getRouteForSection,
} from '@/lib/adminAuth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // =========================================================================
  // 1. ADMIN API ROUTE PROTECTION
  // =========================================================================
  if (pathname.startsWith('/api/admin')) {
    // Whitelist the public admin login endpoint
    if (pathname === '/api/admin/auth/login') {
      return NextResponse.next();
    }

    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Admin session required.' },
        { status: 401 }
      );
    }

    const session = await verifyAdminToken(token);
    if (!session || !session.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Session expired.' },
        { status: 401 }
      );
    }

    return NextResponse.next();
  }

  // =========================================================================
  // 2. ADMIN PAGE ROUTE PROTECTION
  // =========================================================================
  if (pathname.startsWith('/admin')) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = token ? await verifyAdminToken(token) : null;

    // A. Visiting /admin/login
    if (pathname === '/admin/login') {
      if (session) {
        return NextResponse.redirect(new URL('/admin', request.url));
      }
      return NextResponse.next();
    }

    // B. Visiting any protected /admin route without valid session
    if (!session) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // C. Enforce Section Permissions for Staff Admins
    if (session.role === 'staff_admin') {
      const requiredSection = getRequiredPermissionForPath(pathname);
      if (requiredSection && !session.permissions?.includes(requiredSection)) {
        // Redirect to their first available section or /admin
        const firstPermittedSection = session.permissions?.[0] || 'dashboard';
        const fallbackRoute = getRouteForSection(firstPermittedSection);
        return NextResponse.redirect(new URL(fallbackRoute, request.url));
      }
    }

    return NextResponse.next();
  }

  // =========================================================================
  // 3. STOREFRONT CUSTOMER ACCOUNT PROTECTION
  // =========================================================================
  const customerSession = request.cookies.get('horologe_session')?.value;

  if (pathname.startsWith('/account')) {
    if (!customerSession) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (
    pathname === '/login' ||
    pathname === '/signin' ||
    pathname === '/register' ||
    pathname === '/signup'
  ) {
    if (customerSession) {
      return NextResponse.redirect(new URL('/account', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/account/:path*',
    '/login',
    '/signin',
    '/register',
    '/signup',
  ],
};
