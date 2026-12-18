import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { DailyTraffic } from '@/models/DailyTraffic';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';
import { aggregateTrafficDocs } from '@/lib/trafficDates';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatDayLabel(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parts[2];
  return `${day} ${MONTH_NAMES[monthIdx] || parts[1]} ${year}`;
}

function formatMonthLabel(monthStr: string): string {
  const parts = monthStr.split('-');
  if (parts.length !== 2) return monthStr;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${MONTH_NAMES[monthIdx] || parts[1]} ${year}`;
}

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

    const { searchParams } = new URL(req.url);
    const rawGranularity = (searchParams.get('granularity') || 'day').toLowerCase();
    const granularity: 'day' | 'month' | 'year' =
      rawGranularity === 'month' || rawGranularity === 'year' ? rawGranularity : 'day';
    const rawLimit = parseInt(searchParams.get('limit') || '30', 10);
    const limit = Math.max(1, Math.min(365, isNaN(rawLimit) ? 30 : rawLimit));

    await connectToDatabase();

    let rows: Array<{
      key: string;
      label: string;
      uniqueVisitors: number;
      loggedIn: number;
      guests: number;
      pageViews: number;
    }> = [];

    if (granularity === 'day') {
      const docs = await DailyTraffic.find({})
        .sort({ date: -1 })
        .limit(limit)
        .lean();

      rows = docs.map((doc: any) => ({
        key: doc.date,
        label: formatDayLabel(doc.date),
        ...aggregateTrafficDocs([doc]),
      }));
    } else if (granularity === 'month') {
      const docs = await DailyTraffic.find({})
        .sort({ date: -1 })
        .lean();

      const grouped = new Map<string, any[]>();
      for (const doc of docs) {
        const key = String(doc.month || '');
        if (!key) continue;
        const list = grouped.get(key) || [];
        list.push(doc);
        grouped.set(key, list);
      }

      const sortedKeys = Array.from(grouped.keys()).sort((a, b) => b.localeCompare(a)).slice(0, limit);
      rows = sortedKeys.map((key) => ({
        key,
        label: formatMonthLabel(key),
        ...aggregateTrafficDocs(grouped.get(key) || []),
      }));
    } else {
      const docs = await DailyTraffic.find({})
        .sort({ date: -1 })
        .lean();

      const grouped = new Map<string, any[]>();
      for (const doc of docs) {
        const key = String(doc.year || '');
        if (!key) continue;
        const list = grouped.get(key) || [];
        list.push(doc);
        grouped.set(key, list);
      }

      const sortedKeys = Array.from(grouped.keys()).sort((a, b) => b.localeCompare(a)).slice(0, limit);
      rows = sortedKeys.map((key) => ({
        key,
        label: key,
        ...aggregateTrafficDocs(grouped.get(key) || []),
      }));
    }

    return NextResponse.json(
      {
        success: true,
        granularity,
        rows,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('[ADMIN_TRAFFIC_HISTORY_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load traffic history' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
