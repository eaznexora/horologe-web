import mongoose from 'mongoose';
import { Timepiece } from '@/models/Timepiece';
import { ensureOrderInvoice } from '@/lib/invoice';
import { closeVirtualAccount } from '@/lib/razorpay';

export interface ConfirmSettlementOptions {
  utrNumber?: string;
  paymentId?: string;
  paidAt?: Date;
  confirmedByAdmin?: {
    adminId?: string;
    adminEmail?: string;
    confirmedAt?: Date;
  };
}

/**
 * Marks all timepieces in an order as 'sold' once payment is verified & captured.
 */
export async function markOrderTimepiecesSold(items: Array<any> = []): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;

  for (const item of items) {
    if (item.timepieceId && mongoose.Types.ObjectId.isValid(item.timepieceId)) {
      await Timepiece.findByIdAndUpdate(item.timepieceId, {
        $set: { status: 'sold' },
      });
    }
    if (item.reference) {
      await Timepiece.updateMany(
        {
          $or: [
            { slug: String(item.reference).toLowerCase() },
            { reference: item.reference },
          ],
          status: { $ne: 'sold' },
        },
        {
          $set: { status: 'sold' },
        }
      );
    }
  }
}

/**
 * Finalizes payment settlement strictly after cryptographic webhook verification
 * or explicit Admin manual confirmation. Marks the order PAID/CONFIRMED, marks
 * the watch(es) as 'sold', generates the Tax Invoice, and closes any open Virtual Account.
 */
export async function finalizeVerifiedOrderPayment(
  order: any,
  options: ConfirmSettlementOptions = {}
) {
  const resolvedPaidAt = options.paidAt || order.paidAt || new Date();
  const resolvedUtr =
    options.utrNumber?.trim() ||
    order.utrNumber ||
    order.paymentGateway?.utrNumber ||
    '';
  const resolvedPaymentId =
    options.paymentId?.trim() ||
    order.razorpayPaymentId ||
    order.paymentGateway?.razorpayPaymentId ||
    '';

  order.paymentStatus = 'PAID';
  order.orderStatus = 'CONFIRMED';
  order.fulfillmentStatus = order.fulfillmentStatus || 'Processing';
  order.paidAt = resolvedPaidAt;

  if (resolvedUtr) {
    order.utrNumber = resolvedUtr;
  }
  if (resolvedPaymentId) {
    order.razorpayPaymentId = resolvedPaymentId;
  }
  if (options.confirmedByAdmin) {
    order.confirmedByAdmin = options.confirmedByAdmin;
  }

  order.paymentGateway = {
    ...(typeof order.paymentGateway?.toObject === 'function'
      ? order.paymentGateway.toObject()
      : order.paymentGateway),
    gateway: order.paymentGateway?.gateway || 'razorpay',
    method: order.paymentGateway?.method || order.paymentMethod || 'SMART_COLLECT_RTGS',
    paymentStatus: 'captured',
    razorpayPaymentId: resolvedPaymentId || order.paymentGateway?.razorpayPaymentId,
    utrNumber: resolvedUtr || order.paymentGateway?.utrNumber || '',
  };

  await order.save();

  // Mark purchased timepiece(s) as 'sold' only now that payment is verified
  try {
    await markOrderTimepiecesSold(order.items);
  } catch (itemErr) {
    console.error('Error marking timepiece status to sold after verified settlement:', itemErr);
  }

  // Auto-generate official GST Tax Invoice
  try {
    await ensureOrderInvoice(order);
  } catch (invErr) {
    console.error('Error generating tax invoice after verified settlement:', invErr);
  }

  // Auto-close virtual account so no duplicate wire transfers can be sent
  const virtualAccountId =
    order.razorpayVirtualAccountId || order.paymentGateway?.razorpayVirtualAccountId;

  if (virtualAccountId && order.virtualAccountStatus !== 'closed') {
    try {
      await closeVirtualAccount(virtualAccountId);
      order.virtualAccountStatus = 'closed';
      if (order.paymentGateway?.virtualAccountDetails) {
        order.paymentGateway.virtualAccountDetails.status = 'closed';
      }
      await order.save();
    } catch (closeErr) {
      console.warn('Notice: Virtual Account close call:', closeErr);
    }
  }

  return order;
}
