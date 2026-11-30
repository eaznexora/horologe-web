import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Timepiece } from '@/models/Timepiece';
import { Order } from '@/models/Order';
import { User } from '@/models/User';
import { Inquiry } from '@/models/Inquiry';
import { AbandonedCheckout } from '@/models/AbandonedCheckout';
import { InsightArticle } from '@/models/InsightArticle';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();

    if (!q || q.length < 1) {
      return NextResponse.json({
        success: true,
        query: '',
        totalResults: 0,
        groups: [],
      });
    }

    await connectToDatabase();

    const escaped = escapeRegex(q);
    const regex = new RegExp(escaped, 'i');

    const [
      timepieces,
      orders,
      users,
      inquiries,
      abandoned,
      insights,
    ] = await Promise.all([
      // 1. Timepieces
      Timepiece.find({
        $or: [
          { name: regex },
          { brand: regex },
          { reference: regex },
          { model: regex },
          { sku: regex },
        ],
      })
        .select('name brand reference model sku price images status slug')
        .limit(5)
        .lean(),

      // 2. Orders
      Order.find({
        $or: [
          { orderNumber: regex },
          { 'customerSnapshot.name': regex },
          { 'customerSnapshot.email': regex },
          { 'customerSnapshot.phone': regex },
          { 'paymentGateway.razorpayPaymentId': regex },
          { fulfillmentStatus: regex },
        ],
      })
        .select('orderNumber customerSnapshot financials fulfillmentStatus paymentGateway items createdAt')
        .limit(5)
        .lean(),

      // 3. Users
      User.find({
        $or: [
          { name: regex },
          { email: regex },
          { phone: regex },
        ],
      })
        .select('name email phone role status createdAt')
        .limit(5)
        .lean(),

      // 4. Inquiries
      Inquiry.find({
        $or: [
          { name: regex },
          { email: regex },
          { phone: regex },
          { subject: regex },
          { 'timepiece.title': regex },
          { 'timepiece.brand': regex },
        ],
      })
        .select('name email phone subject timepiece type status createdAt')
        .limit(5)
        .lean(),

      // 5. Abandoned Checkouts
      AbandonedCheckout.find({
        $or: [
          { customerName: regex },
          { customerEmail: regex },
          { customerPhone: regex },
          { timepieceTitle: regex },
          { timepieceBrand: regex },
          { timepieceReference: regex },
        ],
      })
        .select('customerName customerEmail customerPhone timepieceTitle timepieceBrand timepieceReference timepiecePrice timepieceImage createdAt lastActiveAt')
        .limit(5)
        .lean(),

      // 6. Insight Articles
      InsightArticle.find({
        $or: [
          { title: regex },
          { slug: regex },
          { category: regex },
        ],
      })
        .select('title slug category readTime status image createdAt')
        .limit(5)
        .lean(),
    ]);

    // Format Groups
    const groups: {
      category: string;
      label: string;
      items: {
        id: string;
        title: string;
        subtitle: string;
        badge?: string;
        meta?: string;
        image?: string;
        url: string;
      }[];
    }[] = [];

    // 1. Timepieces Group
    if (timepieces.length > 0) {
      groups.push({
        category: 'timepieces',
        label: 'Vault Timepieces',
        items: timepieces.map((t: any) => {
          let badge: string | undefined;
          if (typeof t.price === 'number') {
            if (t.price === 0) {
              badge = t.status === 'sold' ? 'ARCHIVE' : 'POA';
            } else {
              badge = `₹${t.price.toLocaleString('en-IN')}`;
            }
          }
          return {
            id: String(t._id),
            title: t.name || 'Untitled Reference',
            subtitle: `${t.brand || 'Horologe'} • Ref: ${t.reference || t.sku || 'N/A'}`,
            badge,
            meta: t.status ? t.status.toUpperCase() : 'ACTIVE',
            image: t.images?.[0] || undefined,
            url: `/admin/products/${t._id}`,
          };
        }),
      });
    }

    // 2. Orders Group
    if (orders.length > 0) {
      groups.push({
        category: 'orders',
        label: 'Orders & Payments',
        items: orders.map((o: any) => {
          const total = o.financials?.totalAmount ?? 0;
          return {
            id: String(o._id),
            title: `Order #${o.orderNumber || 'PENDING'}`,
            subtitle: `${o.customerSnapshot?.name || 'Collector'} • ${o.items?.[0]?.name || 'Timepiece Acquisition'}`,
            badge: `₹${total.toLocaleString('en-IN')}`,
            meta: o.fulfillmentStatus || 'Processing',
            image: o.items?.[0]?.image || undefined,
            url: `/admin/orders`,
          };
        }),
      });
    }

    // 3. Clients Group
    if (users.length > 0) {
      groups.push({
        category: 'users',
        label: 'Maison Clients',
        items: users.map((u: any) => ({
          id: String(u._id),
          title: u.name || 'Unnamed Client',
          subtitle: `${u.email || ''}${u.phone ? ` • ${u.phone}` : ''}`,
          badge: u.role === 'admin' ? 'Executive' : 'Client',
          meta: u.status ? u.status.toUpperCase() : 'ACTIVE',
          url: `/admin/users`,
        })),
      });
    }

    // 4. Inquiries Group
    if (inquiries.length > 0) {
      groups.push({
        category: 'inquiries',
        label: 'Concierge Inquiries',
        items: inquiries.map((iq: any) => ({
          id: String(iq._id),
          title: iq.name || 'Acquisition Inquiry',
          subtitle: `${iq.phone || iq.email || ''} • ${iq.timepiece?.title || iq.subject || 'Concierge'}`,
          badge: iq.type === 'watch' ? 'Watch Inquiry' : 'Concierge',
          meta: iq.status ? iq.status.toUpperCase() : 'NEW',
          image: iq.timepiece?.image || undefined,
          url: `/admin/inquiries`,
        })),
      });
    }

    // 5. Abandoned Checkouts Group
    if (abandoned.length > 0) {
      groups.push({
        category: 'abandoned',
        label: 'Cart Activity & Vault Drops',
        items: abandoned.map((a: any) => ({
          id: String(a._id),
          title: a.customerName || 'Anonymous Collector',
          subtitle: `${a.customerPhone || a.customerEmail || 'No contact'} • ${a.timepieceTitle || 'Vault item'}`,
          badge: a.timepiecePrice ? `₹${a.timepiecePrice.toLocaleString('en-IN')}` : undefined,
          meta: 'ABANDONED',
          image: a.timepieceImage || undefined,
          url: `/admin/cart-activity`,
        })),
      });
    }

    // 6. Editorial Insights Group
    if (insights.length > 0) {
      groups.push({
        category: 'insights',
        label: 'Editorial Insights',
        items: insights.map((art: any) => ({
          id: String(art._id),
          title: art.title || 'Untitled Chronicle',
          subtitle: `${art.category || 'CHRONICLE'} • ${art.readTime || '5 MIN READ'}`,
          badge: art.status === 'published' ? 'Published' : 'Draft',
          meta: art.category,
          image: art.image || undefined,
          url: `/admin/insights`,
        })),
      });
    }

    const totalResults = groups.reduce((acc, g) => acc + g.items.length, 0);

    return NextResponse.json({
      success: true,
      query: q,
      totalResults,
      groups,
    });
  } catch (error: any) {
    console.error('Universal Admin Search Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Search failed' },
      { status: 500 }
    );
  }
}

