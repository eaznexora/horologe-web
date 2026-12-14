import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ActiveVisitor } from '@/models/ActiveVisitor';
import { User } from '@/models/User';
import { SESSION_COOKIE_NAME, verifyUserToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function detectDeviceType(
  hint: unknown,
  userAgent: string
): 'Desktop' | 'Mobile' | 'Tablet' {
  if (hint === 'Mobile' || hint === 'Tablet' || hint === 'Desktop') {
    return hint;
  }
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'Tablet';
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    return 'Mobile';
  }
  return 'Desktop';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sessionId = String(body?.sessionId || '').trim().slice(0, 128);
    const rawPath = String(body?.currentPath || '/').trim().slice(0, 300);
    const currentPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'sessionId is required' },
        { status: 400 }
      );
    }

    // Never count admin portal routes as storefront visitor traffic
    if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
      return NextResponse.json({ success: true, ignored: true }, { status: 200 });
    }

    await connectToDatabase();

    let isAuthenticated = false;
    let userId = '';
    let userName = '';
    let userEmail = '';

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const payload = await verifyUserToken(token);
      if (payload?.id) {
        isAuthenticated = true;
        userId = String(payload.id);
        userEmail = String(payload.email || '').trim();

        const userDoc = await User.findById(payload.id)
          .select('name email')
          .lean();
        if (userDoc) {
          userName = String(userDoc.name || '').trim();
          userEmail = String(userDoc.email || userEmail).trim();
        }
      }
    }

    const userAgent = req.headers.get('user-agent') || '';
    const deviceType = detectDeviceType(body?.deviceType, userAgent);

    await ActiveVisitor.findOneAndUpdate(
      { sessionId },
      {
        $set: {
          sessionId,
          isAuthenticated,
          userId,
          userName,
          userEmail,
          currentPath,
          deviceType,
          lastSeenAt: new Date(),
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: any) {
    console.error('[ANALYTICS_HEARTBEAT_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Heartbeat failed' },
      { status: 500 }
    );
  }
}
