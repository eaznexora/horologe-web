import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Timepiece } from "@/models/Timepiece";
import { verifyRazorpayWebhookSignature, closeVirtualAccount } from "@/lib/razorpay";
import { ensureOrderInvoice } from "@/lib/invoice";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    // Cryptographically verify webhook signature strictly on the server
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (webhookSecret) {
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

          // Update order to PAID & CONFIRMED
          order.paymentStatus = "PAID";
          order.orderStatus = "CONFIRMED";
          order.fulfillmentStatus = "Processing";
          order.utrNumber = utrNumber;
          order.razorpayPaymentId = paymentId;
          order.paidAt = new Date();

          order.paymentGateway = {
            ...order.paymentGateway,
            gateway: "razorpay",
            method: order.paymentGateway?.method || "SMART_COLLECT_RTGS",
            paymentStatus: "captured",
            razorpayPaymentId: paymentId || order.paymentGateway?.razorpayPaymentId,
            utrNumber,
          };

          await order.save();

          // Mark unique purchased timepieces as sold in catalog
          try {
            if (Array.isArray(order.items)) {
              for (const it of order.items) {
                if (it.timepieceId) {
                  await Timepiece.findByIdAndUpdate(it.timepieceId, { $set: { status: "sold" } });
                }
                if (it.reference) {
                  await Timepiece.updateMany(
                    {
                      $or: [
                        { slug: String(it.reference).toLowerCase() },
                        { reference: it.reference },
                      ],
                      status: { $ne: "sold" },
                    },
                    { $set: { status: "sold" } }
                  );
                }
              }
            }
          } catch (itemErr) {
            console.error("Error updating timepiece status to sold in webhook:", itemErr);
          }

          // Auto-generate official GST Tax Invoice
          try {
            await ensureOrderInvoice(order);
          } catch (invErr) {
            console.error("Error generating tax invoice in webhook:", invErr);
          }

          // Auto-close virtual account so no duplicate wire transfers can be sent
          if (virtualAccountId) {
            try {
              await closeVirtualAccount(virtualAccountId);
              order.virtualAccountStatus = "closed";
              if (order.paymentGateway?.virtualAccountDetails) {
                order.paymentGateway.virtualAccountDetails.status = "closed";
              }
              await order.save();
              console.log(`[WEBHOOK]: Virtual Account ${virtualAccountId} auto-closed for order ${order.orderNumber}.`);
            } catch (closeErr) {
              console.warn("Notice: Virtual Account close call:", closeErr);
            }
          }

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
