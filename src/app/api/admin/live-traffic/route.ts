import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ActiveVisitor } from '@/models/ActiveVisitor';
import { DailyTraffic } from '@/models/DailyTraffic';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';
import { aggregateTrafficDocs, getIstDateParts } from '@/lib/trafficDates';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    const adminSession = await verifyAdminToken(token);
    if (!adminSession) {
      return NextResponse.json(
        { success: false, error: 'Invalid admin session' },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }

    await connectToDatabase();

    const nowMs = Date.now();
    const activeSince = new Date(nowMs - 60_000);
    const { date: todayDate, month: currentMonth } = getIstDateParts(new Date(nowMs));

    const [activeDocs, monthTrafficDocs] = await Promise.all([
      ActiveVisitor.find({
        lastSeenAt: { $gte: activeSince },
        currentPath: { $not: /^\/admin(\/|$)/ },
      })
        .sort({ lastSeenAt: -1 })
        .limit(100)
        .lean(),
      DailyTraffic.find({ month: currentMonth }).lean(),
    ]);

    const todayDoc = monthTrafficDocs.find((d: any) => d.date === todayDate);
    const today = aggregateTrafficDocs(todayDoc ? [todayDoc] : []);
    const thisMonth = aggregateTrafficDocs(monthTrafficDocs);

    const loggedInCount = activeDocs.filter((d) => Boolean(d.isAuthenticated)).length;
    const totalOnline = activeDocs.length;
    const guestCount = totalOnline - loggedInCount;

    const activeSessions = activeDocs.map((doc) => {
      const seenMs = doc.lastSeenAt ? new Date(doc.lastSeenAt).getTime() : nowMs;
      const secondsAgo = Math.max(0, Math.round((nowMs - seenMs) / 1000));

      return {
        sessionId: doc.sessionId,
        isAuthenticated: Boolean(doc.isAuthenticated),
        displayName: doc.isAuthenticated
          ? doc.userName || doc.userEmail || 'Signed-In Collector'
          : 'Guest Visitor',
        userEmail: doc.isAuthenticated ? doc.userEmail || '' : '',
        currentPath: doc.currentPath || '/',
        deviceType: doc.deviceType || 'Desktop',
        secondsAgo,
      };
    });

    return NextResponse.json(
      {
        success: true,
        totalOnline,
        loggedInCount,
        guestCount,
        activeSessions,
        today,
        thisMonth,
        checkedAt: new Date(nowMs).toISOString(),
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('[ADMIN_LIVE_TRAFFIC_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load live traffic' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
