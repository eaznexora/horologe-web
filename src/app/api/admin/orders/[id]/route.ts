import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { Order } from '@/models/Order';
import { ensureOrderInvoice } from '@/lib/invoice';
import { finalizeVerifiedOrderPayment } from '@/lib/orderSettlement';
import { verifyAdminToken, ADMIN_COOKIE_NAME } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await connectToDatabase();

    let order = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      order = await Order.findById(id).lean();
    }
    if (!order) {
      order = await Order.findOne({ orderNumber: id }).lean();
    }

    if (!order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    if (!order.invoiceNumber) {
      const inv = await ensureOrderInvoice(order);
      order.invoiceNumber = inv.invoiceNumber;
      order.invoiceDate = inv.invoiceDate;
    }

    return NextResponse.json({ success: true, order });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Defense-in-depth: explicitly verify authenticated Admin session
    const cookieStore = await cookies();
    const adminToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const adminSession = adminToken ? await verifyAdminToken(adminToken) : null;
    if (!adminSession || !adminSession.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin authentication required.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { fulfillmentStatus, paymentStatus, confirmPayment, utrNumber } = body;

    await connectToDatabase();

    let orderDoc = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      orderDoc = await Order.findById(id);
    }
    if (!orderDoc) {
      orderDoc = await Order.findOne({ orderNumber: id });
    }
    if (!orderDoc) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    if (fulfillmentStatus) {
      if (!['Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(fulfillmentStatus)) {
        return NextResponse.json(
          { success: false, error: 'Invalid fulfillment status value' },
          { status: 400 }
        );
      }
      orderDoc.fulfillmentStatus = fulfillmentStatus;
    }

    const normalizedPayStatus = paymentStatus ? String(paymentStatus).trim().toLowerCase() : '';
    const isManualConfirmation =
      Boolean(confirmPayment) ||
      normalizedPayStatus === 'captured' ||
      normalizedPayStatus === 'paid';

    if (isManualConfirmation) {
      await finalizeVerifiedOrderPayment(orderDoc, {
        utrNumber: typeof utrNumber === 'string' ? utrNumber.trim() : undefined,
        paidAt: new Date(),
        confirmedByAdmin: {
          adminId: adminSession.id,
          adminEmail: adminSession.email,
          confirmedAt: new Date(),
        },
      });
    } else if (normalizedPayStatus) {
      if (!['pending', 'failed'].includes(normalizedPayStatus)) {
        return NextResponse.json(
          { success: false, error: 'Invalid payment status value' },
          { status: 400 }
        );
      }
      orderDoc.paymentStatus = normalizedPayStatus === 'failed' ? 'FAILED' : 'PENDING';
      orderDoc.orderStatus = normalizedPayStatus === 'failed' ? 'CANCELLED' : 'PENDING';
      orderDoc.paymentGateway = {
        ...(typeof (orderDoc.paymentGateway as any)?.toObject === 'function'
          ? (orderDoc.paymentGateway as any).toObject()
          : orderDoc.paymentGateway),
        paymentStatus: normalizedPayStatus as 'pending' | 'failed',
      };
      await orderDoc.save();
    } else if (fulfillmentStatus) {
      await orderDoc.save();
    }

    const updated = orderDoc.toObject();

    if (!updated.invoiceNumber) {
      const inv = await ensureOrderInvoice(updated);
      updated.invoiceNumber = inv.invoiceNumber;
      updated.invoiceDate = inv.invoiceDate;
    }

    return NextResponse.json({
      success: true,
      message: isManualConfirmation
        ? 'Payment verified & captured. Timepiece marked ACQUIRED.'
        : 'Order updated successfully',
      order: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
