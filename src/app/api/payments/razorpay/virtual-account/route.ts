import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { createSmartCollectVirtualAccount } from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, orderNumber, amount, customerName, customerEmail, customerPhone, timepieceTitle } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: "A valid acquisition amount is required to create a Virtual Account." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if order exists
    let existingOrder = null;
    if (orderId) {
      existingOrder = await Order.findById(orderId);
    } else if (orderNumber) {
      existingOrder = await Order.findOne({ orderNumber });
    }

    // Convert amount to paise for Razorpay
    const amountInPaise = Math.round(Number(amount) * 100);

    const refNumber = existingOrder?.orderNumber || orderNumber || `HR-VAULT-${Date.now().toString(36).toUpperCase()}`;

    // Create Virtual Account via server-side Razorpay Smart Collect SDK
    // Strictly runs on the server using process.env.RAZORPAY_KEY_ID & process.env.RAZORPAY_KEY_SECRET
    const virtualAccountResponse: any = await createSmartCollectVirtualAccount({
      name: "Horologe Royale Private Client Escrow",
      description: `Timepiece Acquisition - Ref ${refNumber}`,
      amountExpectedInPaise: amountInPaise,
      notes: {
        orderNumber: refNumber,
        customerName: customerName || existingOrder?.customerSnapshot?.name || "",
        customerEmail: customerEmail || existingOrder?.customerSnapshot?.email || "",
        customerPhone: customerPhone || existingOrder?.customerSnapshot?.phone || "",
        timepiece: timepieceTitle || existingOrder?.items?.[0]?.name || "Certified Luxury Timepiece",
      },
      acceptBankTransfer: true,
      acceptUpiVpa: true,
    });

    // Extract bank receiver details from Razorpay response
    const bankReceiver = virtualAccountResponse.receivers?.find(
      (r: any) => r.entity === "bank_account" || r.ifsc
    );
    const vpaReceiver = virtualAccountResponse.receivers?.find(
      (r: any) => r.entity === "vpa" || r.handle
    );

    const virtualAccountDetails = {
      virtualAccountId: virtualAccountResponse.id,
      accountNumber: bankReceiver?.account_number || "",
      ifsc: bankReceiver?.ifsc || "",
      bankName: bankReceiver?.bank_name || "Razorpay / Partner Bank",
      beneficiaryName: bankReceiver?.name || "Horologe Royale Private Client Escrow",
      vpaAddress: vpaReceiver?.address || "",
      amountExpected: amount,
      status: virtualAccountResponse.status || "active",
      closeBy: virtualAccountResponse.close_by || null,
    };

    // If linked to an existing order, update the order with the virtual account
    if (existingOrder) {
      existingOrder.paymentGateway = {
        ...existingOrder.paymentGateway,
        gateway: "razorpay",
        method: "bank_transfer_rtgs_neft",
        razorpayVirtualAccountId: virtualAccountResponse.id,
        virtualAccountDetails: {
          accountNumber: virtualAccountDetails.accountNumber,
          ifsc: virtualAccountDetails.ifsc,
          bankName: virtualAccountDetails.bankName,
          beneficiaryName: virtualAccountDetails.beneficiaryName,
        },
        paymentStatus: "pending",
      };
      await existingOrder.save();
    }

    return NextResponse.json({
      success: true,
      virtualAccount: virtualAccountDetails,
    });
  } catch (error: any) {
    console.error("Error creating Razorpay Virtual Account for RTGS/NEFT:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to provision Smart Collect Virtual Account",
      },
      { status: 500 }
    );
  }
}
