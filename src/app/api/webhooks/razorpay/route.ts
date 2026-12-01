import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { finalizeVerifiedOrderPayment } from "@/lib/orderSettlement";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    // Cryptographically verify webhook signature strictly on the server (fail-closed)
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("RAZORPAY_WEBHOOK_SECRET is not configured. Rejecting webhook.");
      return NextResponse.json(
        { success: false, error: "Webhook signature verification is not configured." },
        { status: 500 }
      );
    }

    if (!signature) {
      return NextResponse.json(
        { success: false, error: "Missing x-razorpay-signature header" },
        { status: 400 }
      );
    }

    const isValid = verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret);
    if (!isValid) {
      console.warn("Invalid Razorpay webhook signature rejected.");
      return NextResponse.json(
        { success: false, error: "Invalid cryptographic signature" },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    await connectToDatabase();

    const eventType = event.event;

    // =========================================================================
    // 1. EVENT: virtual_account.credited OR payment.captured
    // =========================================================================
    if (eventType === "virtual_account.credited" || eventType === "payment.captured") {
      const paymentEntity = event.payload?.payment?.entity;
      const virtualAccountEntity = event.payload?.virtual_account?.entity;

      const virtualAccountId = virtualAccountEntity?.id || paymentEntity?.virtual_account_id;
      const paymentId = paymentEntity?.id;
      const amountInPaise = paymentEntity?.amount || 0;
      const notes = virtualAccountEntity?.notes || paymentEntity?.notes || {};
      const orderNumber = notes.orderNumber;

      // Extract Bank UTR (Unique Transaction Reference) for RTGS / NEFT / IMPS
      const utrNumber =
        paymentEntity?.acquirer_data?.bank_transaction_id ||
        paymentEntity?.acquirer_data?.utr ||
        paymentEntity?.acquirer_data?.rrn ||
        paymentEntity?.acquirer_data?.auth_code ||
        paymentId ||
        "";

      const query: any = {};
      if (virtualAccountId) {
        query.$or = [
          { razorpayVirtualAccountId: virtualAccountId },
          { "paymentGateway.razorpayVirtualAccountId": virtualAccountId },
        ];
      } else if (orderNumber) {
        query.orderNumber = orderNumber;
      }

      if (Object.keys(query).length > 0) {
        const order = await Order.findOne(query);
        if (order) {
          // Idempotency: If order is already paid, return 200 OK immediately
          if (
            order.paymentStatus === "PAID" ||
            order.paymentGateway?.paymentStatus === "captured"
          ) {
            console.log(`[WEBHOOK_IDEMPOTENT]: Order ${order.orderNumber} already marked PAID.`);
            return NextResponse.json({
              success: true,
              message: "Order already reconciled (idempotent)",
              orderNumber: order.orderNumber,
            });
          }

          // Verify credited amount against expected total
          const expectedPaise = Math.round((order.financials?.totalAmount || 0) * 100);
          if (amountInPaise > 0 && expectedPaise > 0 && amountInPaise < expectedPaise) {
            console.warn(
              `[WEBHOOK_PARTIAL_CREDIT]: Order ${order.orderNumber} received ${amountInPaise} paise, expected ${expectedPaise} paise.`
            );
          }

          // Finalize verified settlement: mark order PAID, mark watch sold, generate invoice, close virtual account
          await finalizeVerifiedOrderPayment(order, {
            utrNumber,
            paymentId,
            paidAt: new Date(),
          });

          console.log(`[WEBHOOK_SUCCESS]: Order ${order.orderNumber} settled with UTR: ${utrNumber}`);
        }
      }
    }

    // =========================================================================
    // 2. EVENT: virtual_account.closed
    // =========================================================================
    if (eventType === "virtual_account.closed") {
      const vaEntity = event.payload?.virtual_account?.entity;
      const vaId = vaEntity?.id;
      if (vaId) {
        await Order.updateMany(
          {
            $or: [
              { razorpayVirtualAccountId: vaId },
              { "paymentGateway.razorpayVirtualAccountId": vaId },
            ],
          },
          {
            $set: {
              virtualAccountStatus: "closed",
              "paymentGateway.virtualAccountDetails.status": "closed",
            },
          }
        );
      }
    }

    return NextResponse.json({ success: true, status: "event_processed" });
  } catch (error: any) {
    console.error("Error processing Razorpay webhook:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Webhook processing error" },
      { status: 500 }
    );
  }
}
