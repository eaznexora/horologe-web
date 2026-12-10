import type { NextRequest } from 'next/server';

export const OAUTH_STATE_COOKIE_NAME = 'horologe_oauth_state';

/**
 * Resolves the canonical public origin for OAuth redirect_uri construction,
 * respecting reverse-proxy forwarding headers, NEXT_PUBLIC_SITE_URL, and req.url.
 */
export function resolveOAuthOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.get('host')?.split(',')[0]?.trim();

  if (host) {
    const isLocalHost =
      host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const forwardedProto = req.headers
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim();
    const proto = forwardedProto || (isLocalHost ? 'http' : 'https');
    return `${proto}://${host}`;
  }

  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }

  return new URL(req.url).origin;
}

/**
 * Ensures OAuth post-login redirect targets remain relative internal paths.
 */
export function sanitizeRedirectPath(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '/account';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/account';
  }
  return trimmed;
}
