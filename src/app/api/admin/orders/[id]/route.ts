import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { Order } from '@/models/Order';
import { ensureOrderInvoice } from '@/lib/invoice';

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
    const { id } = await params;
    const body = await req.json();
    const { fulfillmentStatus, paymentStatus } = body;

    await connectToDatabase();

    const updateFields: Record<string, any> = {};

    if (fulfillmentStatus) {
      if (!['Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(fulfillmentStatus)) {
        return NextResponse.json(
          { success: false, error: 'Invalid fulfillment status value' },
          { status: 400 }
        );
      }
      updateFields.fulfillmentStatus = fulfillmentStatus;
    }

    if (paymentStatus) {
      if (!['pending', 'captured', 'failed'].includes(paymentStatus)) {
        return NextResponse.json(
          { success: false, error: 'Invalid payment status value' },
          { status: 400 }
        );
      }
      updateFields['paymentGateway.paymentStatus'] = paymentStatus;
    }

    const updated = await Order.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    if (!updated.invoiceNumber) {
      const inv = await ensureOrderInvoice(updated);
      updated.invoiceNumber = inv.invoiceNumber;
      updated.invoiceDate = inv.invoiceDate;
    }

    return NextResponse.json({
      success: true,
      message: 'Order updated successfully',
      order: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
