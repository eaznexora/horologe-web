import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Timepiece } from "@/models/Timepiece";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { ensureOrderInvoice } from "@/lib/invoice";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
      return NextResponse.json(
        { success: false, error: "Missing x-razorpay-signature header" },
        { status: 400 }
      );
    }

    // Cryptographically verify webhook signature strictly on the server
    const isValid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!isValid) {
      console.warn("Invalid Razorpay webhook signature detected.");
      return NextResponse.json(
        { success: false, error: "Invalid cryptographic signature" },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    await connectToDatabase();

    const eventType = event.event;

    // Handle Smart Collect (Virtual Account) credit event for RTGS / NEFT / IMPS
    if (eventType === "virtual_account.credited" || eventType === "payment.captured") {
      const paymentEntity = event.payload?.payment?.entity;
      const virtualAccountEntity = event.payload?.virtual_account?.entity;

      const virtualAccountId = virtualAccountEntity?.id || paymentEntity?.virtual_account_id;
      const paymentId = paymentEntity?.id;
      const notes = virtualAccountEntity?.notes || paymentEntity?.notes || {};
      const orderNumber = notes.orderNumber;

      const query: any = {};
      if (virtualAccountId) {
        query["paymentGateway.razorpayVirtualAccountId"] = virtualAccountId;
      } else if (orderNumber) {
        query.orderNumber = orderNumber;
      }

      if (Object.keys(query).length > 0) {
        const order = await Order.findOne(query);
        if (order) {
          order.paymentGateway = {
            ...order.paymentGateway,
            paymentStatus: "captured",
            razorpayPaymentId: paymentId || order.paymentGateway?.razorpayPaymentId,
          };
          await order.save();

          // Mark purchased timepieces as sold in catalog
          try {
            if (Array.isArray(order.items)) {
              for (const it of order.items) {
                if (it.timepieceId) {
                  await Timepiece.findByIdAndUpdate(it.timepieceId, { $set: { status: "sold" } });
                }
              }
            }
          } catch (itemErr) {
            console.error("Error updating timepiece status to sold in webhook:", itemErr);
          }

          try {
            await ensureOrderInvoice(order);
          } catch (e) {
            console.error("Error generating invoice in webhook:", e);
          }
          console.log(`Order ${order.orderNumber} successfully marked as captured via Smart Collect webhook.`);
        }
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
