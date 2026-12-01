import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Order } from '@/models/Order';
import { ensureOrderInvoice } from '@/lib/invoice';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const paymentStatus = searchParams.get('paymentStatus')?.trim();
    const fulfillmentStatus = searchParams.get('fulfillmentStatus')?.trim();
    const search = searchParams.get('search')?.trim();
    const sort = searchParams.get('sort')?.trim() || 'newest';

    const query: Record<string, unknown> = {};

    if (paymentStatus && paymentStatus !== 'all') {
      if (paymentStatus === 'captured' || paymentStatus === 'paid') {
        query.$and = [
          ...(Array.isArray(query.$and) ? query.$and : []),
          {
            $or: [
              { paymentStatus: 'PAID' },
              { 'paymentGateway.paymentStatus': 'captured' },
            ],
          },
        ];
      } else if (paymentStatus === 'pending') {
        query.$and = [
          ...(Array.isArray(query.$and) ? query.$and : []),
          {
            paymentStatus: { $ne: 'PAID' },
            'paymentGateway.paymentStatus': 'pending',
          },
        ];
      } else {
        query['paymentGateway.paymentStatus'] = paymentStatus;
      }
    }

    if (fulfillmentStatus && fulfillmentStatus !== 'all') {
      query.fulfillmentStatus = fulfillmentStatus;
    }

    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { utrNumber: { $regex: search, $options: 'i' } },
        { customerGstin: { $regex: search, $options: 'i' } },
        { customerPan: { $regex: search, $options: 'i' } },
        { 'customerSnapshot.name': { $regex: search, $options: 'i' } },
        { 'customerSnapshot.email': { $regex: search, $options: 'i' } },
        { 'customerSnapshot.phone': { $regex: search, $options: 'i' } },
        { 'items.name': { $regex: search, $options: 'i' } },
        { 'items.brand': { $regex: search, $options: 'i' } },
        { 'items.reference': { $regex: search, $options: 'i' } },
        { 'paymentGateway.razorpayPaymentId': { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };
    if (sort === 'total_high') sortOption = { 'financials.totalAmount': -1 };
    if (sort === 'total_low') sortOption = { 'financials.totalAmount': 1 };

    const [orders, total, capturedCount, pendingCount, deliveredCount] = await Promise.all([
      Order.find(query).sort(sortOption).lean(),
      Order.countDocuments({}),
      Order.countDocuments({
        $or: [
          { paymentStatus: 'PAID' },
          { 'paymentGateway.paymentStatus': 'captured' },
        ],
      }),
      Order.countDocuments({
        paymentStatus: { $ne: 'PAID' },
        'paymentGateway.paymentStatus': 'pending',
      }),
      Order.countDocuments({ fulfillmentStatus: 'Delivered' }),
    ]);

    // Ensure all queried orders have their sequential invoice assigned
    const hydratedOrders = await Promise.all(
      orders.map(async (o: any) => {
        if (!o.invoiceNumber) {
          try {
            const inv = await ensureOrderInvoice(o);
            return {
              ...o,
              invoiceNumber: inv.invoiceNumber,
              invoiceDate: inv.invoiceDate,
            };
          } catch {
            return o;
          }
        }
        return o;
      })
    );

    return NextResponse.json({
      success: true,
      orders: hydratedOrders,
      metrics: {
        total,
        capturedCount,
        pendingCount,
        deliveredCount,
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/admin/orders:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to retrieve admin orders' },
      { status: 500 }
    );
  }
}
