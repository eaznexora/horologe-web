import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Order } from '@/models/Order';
import { AbandonedCheckout } from '@/models/AbandonedCheckout';
import { Inquiry } from '@/models/Inquiry';
import { User } from '@/models/User';
import { AdminNotificationState } from '@/models/AdminNotificationState';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface RawNotificationItem {
  id: string;
  category: 'order' | 'abandoned' | 'inquiry' | 'user';
  status?: 'awaiting_payment' | 'pending' | 'captured' | 'paid' | 'failed';
  title: string;
  subtitle: string;
  meta?: string;
  url: string;
  timestamp: Date;
}

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const scope = (searchParams.get('scope') || 'recent').trim().toLowerCase();
    const category = (searchParams.get('category') || 'all').trim().toLowerCase();

    // 1. Calculate time boundaries: strictly 48 hours for recent, 48h to 90d for archive
    const now = Date.now();
    const threshold48h = new Date(now - 48 * 60 * 60 * 1000);
    const threshold90d = new Date(now - 90 * 24 * 60 * 60 * 1000);

    const isArchive = scope === 'archive';
    const dateFilter = isArchive
      ? { $lt: threshold48h, $gte: threshold90d }
      : { $gte: threshold48h };

    const limitPerStream = isArchive ? 40 : 25;

    // 2. Fetch or initialize notification read state
    let state = await AdminNotificationState.findOne({ key: 'global_admin' });
    if (!state) {
      state = await AdminNotificationState.create({
        key: 'global_admin',
        lastSeenAt: new Date(0),
        readItemIds: [],
      });
    }

    const lastSeenTime = new Date(state.lastSeenAt || 0).getTime();
    const readIdsSet = new Set(state.readItemIds || []);

    // 3. Build parallel queries based on category filter
    const queryOrders = category === 'all' || category === 'order';
    const queryAbandoned = category === 'all' || category === 'abandoned';
    const queryInquiries = category === 'all' || category === 'inquiry';
    const queryUsers = category === 'all' || category === 'user';

    const [orders, abandonedList, inquiries, users] = await Promise.all([
      queryOrders
        ? Order.find({
            $or: [
              { createdAt: dateFilter },
              { paidAt: dateFilter },
            ],
          })
            .sort({ createdAt: -1 })
            .limit(limitPerStream)
            .select(
              'orderNumber customerSnapshot financials paymentGateway paymentMethod paymentStatus orderStatus virtualAccountStatus razorpayVirtualAccountId utrNumber paidAt items createdAt updatedAt'
            )
            .lean()
        : Promise.resolve([]),

      queryAbandoned
        ? AbandonedCheckout.find({ createdAt: dateFilter })
            .sort({ createdAt: -1 })
            .limit(limitPerStream)
            .select('customerName customerEmail customerPhone timepieceTitle timepiecePrice lastActiveAt createdAt')
            .lean()
        : Promise.resolve([]),

      queryInquiries
        ? Inquiry.find({ createdAt: dateFilter })
            .sort({ createdAt: -1 })
            .limit(limitPerStream)
            .select('name email phone subject timepiece type status createdAt')
            .lean()
        : Promise.resolve([]),

      queryUsers
        ? User.find({ role: 'customer', createdAt: dateFilter })
            .sort({ createdAt: -1 })
            .limit(limitPerStream)
            .select('name email phone createdAt')
            .lean()
        : Promise.resolve([]),
    ]);

    const rawItems: RawNotificationItem[] = [];

    const inActiveDateWindow = (ts: Date) => {
      const ms = ts.getTime();
      if (isArchive) {
        return ms < threshold48h.getTime() && ms >= threshold90d.getTime();
      }
      return ms >= threshold48h.getTime();
    };

    // Map Orders: cleanly separate unpaid 24h payment window openings from verified Payment Captured confirmations
    orders.forEach((o: any) => {
      const amount = o.financials?.totalAmount ?? 0;
      const formattedPrice = `₹${amount.toLocaleString('en-IN')}`;
      const isPaid =
        o.paymentStatus === 'PAID' ||
        (o.paymentStatus !== 'PENDING' &&
          o.paymentStatus !== 'FAILED' &&
          o.paymentGateway?.paymentStatus === 'captured');
      const isFailed =
        o.paymentStatus === 'FAILED' ||
        o.paymentGateway?.paymentStatus === 'failed';
      const isVirtualAccount =
        o.paymentMethod === 'SMART_COLLECT_RTGS' ||
        o.paymentGateway?.method === 'SMART_COLLECT_RTGS' ||
        o.paymentGateway?.method === 'bank_transfer_rtgs_neft' ||
        Boolean(o.razorpayVirtualAccountId || o.paymentGateway?.razorpayVirtualAccountId);

      const createdTs = new Date(o.createdAt || Date.now());
      const paidTs = new Date(o.paidAt || o.updatedAt || o.createdAt || Date.now());
      const clientLabel = o.customerSnapshot?.name || 'Client';
      const watchLabel = o.items?.[0]?.name || 'Timepiece';
      const utrLabel = o.utrNumber || o.paymentGateway?.utrNumber || '';

      // 1. Unpaid / Awaiting Bank Transfer (24h window opened)
      if (!isPaid && !isFailed && inActiveDateWindow(createdTs)) {
        rawItems.push({
          id: `order-pending-${o._id}`,
          category: 'order',
          status: 'awaiting_payment',
          title: isVirtualAccount
            ? `24h Payment Window Opened — ${formattedPrice}`
            : `Awaiting Bank Transfer (24h Window) — ${formattedPrice}`,
          subtitle: `${clientLabel} • ${watchLabel} • #${o.orderNumber || 'PENDING'}`,
          meta: `Pending • ${formattedPrice}`,
          url: '/admin/orders',
          timestamp: createdTs,
        });
      }

      // 2. Verified Payment Captured (strictly from webhook signature or admin confirmation)
      if (isPaid && inActiveDateWindow(paidTs)) {
        rawItems.push({
          id: `order-captured-${o._id}`,
          category: 'order',
          status: 'captured',
          title: `Payment Captured — ${formattedPrice}`,
          subtitle: `${clientLabel} • ${watchLabel}${utrLabel ? ` • UTR ${utrLabel}` : ''}`,
          meta: formattedPrice,
          url: '/admin/orders',
          timestamp: paidTs,
        });
      }
    });

    // Map Abandoned Checkouts
    abandonedList.forEach((a: any) => {
      const price = a.timepiecePrice ? `₹${a.timepiecePrice.toLocaleString('en-IN')}` : '';
      rawItems.push({
        id: `abandoned-${a._id}`,
        category: 'abandoned',
        title: 'Left Mid-Checkout',
        subtitle: `${a.customerName || 'Anonymous Collector'} • ${a.timepieceTitle || 'Vault Timepiece'}`,
        meta: price,
        url: '/admin/cart-activity',
        timestamp: new Date(a.createdAt || a.lastActiveAt || Date.now()),
      });
    });

    // Map Inquiries
    inquiries.forEach((iq: any) => {
      rawItems.push({
        id: `inquiry-${iq._id}`,
        category: 'inquiry',
        title: iq.type === 'watch' ? 'Timepiece Acquisition Request' : 'Private Concierge Inquiry',
        subtitle: `${iq.name || 'Collector'} • ${iq.timepiece?.title || iq.subject || 'Acquisition'}`,
        meta: iq.phone || iq.email,
        url: '/admin/inquiries',
        timestamp: new Date(iq.createdAt || Date.now()),
      });
    });

    // Map Client Registrations
    users.forEach((u: any) => {
      rawItems.push({
        id: `user-${u._id}`,
        category: 'user',
        title: 'New Client Registered',
        subtitle: `${u.name || 'Client'} • ${u.email || ''}`,
        meta: u.phone,
        url: '/admin/users',
        timestamp: new Date(u.createdAt || Date.now()),
      });
    });

    // Sort chronologically descending
    rawItems.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Slice results
    const maxItems = isArchive ? 60 : 25;
    const items = rawItems.slice(0, maxItems).map((item) => {
      const isUnread =
        !isArchive &&
        item.timestamp.getTime() > lastSeenTime &&
        !readIdsSet.has(item.id);

      return {
        id: item.id,
        category: item.category,
        status: item.status,
        title: item.title,
        subtitle: item.subtitle,
        meta: item.meta,
        url: item.url,
        timestamp: item.timestamp.toISOString(),
        isUnread,
      };
    });

    const unreadCount = isArchive ? 0 : items.filter((i) => i.isUnread).length;

    return NextResponse.json({
      success: true,
      scope: isArchive ? 'archive' : 'recent',
      category,
      unreadCount,
      totalCount: items.length,
      items,
      lastSeenAt: state.lastSeenAt,
    });
  } catch (error: any) {
    console.error('Admin Notifications GET Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const body = await req.json().catch(() => ({}));
    const { action, id } = body;

    let state = await AdminNotificationState.findOne({ key: 'global_admin' });
    if (!state) {
      state = await AdminNotificationState.create({
        key: 'global_admin',
        lastSeenAt: new Date(0),
        readItemIds: [],
      });
    }

    if (action === 'mark_all_read') {
      state.lastSeenAt = new Date();
      await state.save();

      return NextResponse.json({
        success: true,
        message: 'All notifications marked as read',
        unreadCount: 0,
        lastSeenAt: state.lastSeenAt,
      });
    }

    if (action === 'mark_read' && id) {
      if (!state.readItemIds.includes(id)) {
        state.readItemIds.push(id);
        if (state.readItemIds.length > 500) {
          state.readItemIds = state.readItemIds.slice(-500);
        }
        await state.save();
      }

      return NextResponse.json({
        success: true,
        message: `Notification ${id} marked as read`,
      });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action or missing parameters' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Admin Notifications POST Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update notification state' },
      { status: 500 }
    );
  }
}
