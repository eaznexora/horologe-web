import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';
import { setSessionCookie, signUserToken } from '@/lib/auth';
import {
  OAUTH_STATE_COOKIE_NAME,
  resolveOAuthOrigin,
  sanitizeRedirectPath,
} from '@/lib/googleOAuth';

export const dynamic = 'force-dynamic';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function redirectWithClearedState(targetUrl: URL): NextResponse {
  const res = NextResponse.redirect(targetUrl);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}

export async function GET(req: NextRequest) {
  const origin = resolveOAuthOrigin(req);
  const { searchParams } = new URL(req.url);

  const buildErrorRedirect = (errorCode: string) => {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('error', errorCode);
    return redirectWithClearedState(loginUrl);
  };

  const oauthError = searchParams.get('error');
  const code = searchParams.get('code');
  const stateParam = searchParams.get('state');

  if (oauthError || !code || !stateParam) {
    return buildErrorRedirect('google_auth_failed');
  }

  const cookieStore = await cookies();
  const rawStateCookie = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;
  if (!rawStateCookie) {
    return buildErrorRedirect('google_auth_failed');
  }

  let storedState = '';
  let redirectTarget = '/account';
  try {
    const parsed = JSON.parse(rawStateCookie) as {
      state?: string;
      redirect?: string;
    };
    storedState = parsed.state || '';
    redirectTarget = sanitizeRedirectPath(parsed.redirect);
  } catch {
    return buildErrorRedirect('google_auth_failed');
  }

  if (!storedState || storedState !== stateParam) {
    return buildErrorRedirect('google_auth_failed');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return buildErrorRedirect('google_not_configured');
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = (await tokenRes.json().catch(() => null)) as GoogleTokenResponse | null;
    if (!tokenRes.ok || !tokenData?.access_token) {
      return buildErrorRedirect('google_auth_failed');
    }

    const userInfoRes = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
        cache: 'no-store',
      }
    );

    const profile = (await userInfoRes.json().catch(() => null)) as GoogleUserInfo | null;
    if (!userInfoRes.ok || !profile?.email || profile.email_verified === false) {
      return buildErrorRedirect('google_auth_failed');
    }

    const normalizedEmail = profile.email.toLowerCase().trim();
    const displayName =
      profile.name?.trim() || normalizedEmail.split('@')[0] || 'Collector';

    await connectToDatabase();

    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      user = await User.create({
        name: displayName,
        email: normalizedEmail,
        avatar: profile.picture?.trim() || '',
        emailVerified: true,
        role: 'customer',
        status: 'active',
      });
    } else {
      if (user.status === 'blocked') {
        return buildErrorRedirect('account_suspended');
      }

      let changed = false;
      if (profile.picture && user.avatar !== profile.picture.trim()) {
        user.avatar = profile.picture.trim();
        changed = true;
      }
      if (!user.emailVerified) {
        user.emailVerified = true;
        changed = true;
      }
      if (!user.name && displayName) {
        user.name = displayName;
        changed = true;
      }
      if (changed) {
        await user.save();
      }
    }

    const token = await signUserToken({
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    await setSessionCookie(token);

    const successUrl = new URL(redirectTarget, origin);
    return redirectWithClearedState(successUrl);
  } catch (err) {
    console.error('[API_AUTH_GOOGLE_CALLBACK_ERROR]:', err);
    return buildErrorRedirect('google_auth_failed');
  }
}
