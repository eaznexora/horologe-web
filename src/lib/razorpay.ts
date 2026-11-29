import Razorpay from "razorpay";
import crypto from "crypto";

// Ensure this file is never executed or imported in client bundles
if (typeof window !== "undefined") {
  throw new Error("Razorpay server SDK must only be invoked in server-side contexts.");
}

let razorpayInstance: Razorpay | null = null;

/**
 * Returns a configured Razorpay server client.
 * Uses process.env.RAZORPAY_KEY_ID and process.env.RAZORPAY_KEY_SECRET.
 * Secrets are strictly isolated to the server runtime.
 */
export function getRazorpayClient(): Razorpay {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error(
      "Razorpay credentials missing. Please define RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment variables."
    );
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id,
      key_secret,
    });
  }

  return razorpayInstance;
}

export interface SmartCollectReceiverParams {
  types: ("bank_account" | "vpa")[];
  notes?: Record<string, string>;
}

export interface CreateVirtualAccountInput {
  name?: string;
  description?: string;
  amountExpectedInPaise?: number; // In paise (e.g., ₹25,00,000 = 250000000 paise)
  customerId?: string;
  closeByUnixTimestamp?: number;
  notes?: Record<string, string | number>;
  acceptBankTransfer?: boolean;
  acceptUpiVpa?: boolean;
}

/**
 * Provisions a Razorpay Smart Collect Virtual Account for high-ticket RTGS / NEFT / IMPS transfers.
 * Creates dedicated virtual bank account numbers with custom IFSC for automatic reconciliation.
 */
export async function createSmartCollectVirtualAccount(input: CreateVirtualAccountInput) {
  const razorpay = getRazorpayClient();

  const receiverTypes: ("bank_account" | "vpa")[] = [];
  if (input.acceptBankTransfer !== false) {
    receiverTypes.push("bank_account");
  }
  if (input.acceptUpiVpa) {
    receiverTypes.push("vpa");
  }
  if (receiverTypes.length === 0) {
    receiverTypes.push("bank_account");
  }

  const payload: any = {
    receivers: {
      types: receiverTypes,
    },
    description: input.description || "Horologe Royale Private Acquisition",
    notes: input.notes || {},
  };

  if (input.name) {
    payload.name = input.name;
  }
  if (input.amountExpectedInPaise && input.amountExpectedInPaise > 0) {
    payload.amount_expected = input.amountExpectedInPaise;
  }
  if (input.customerId) {
    payload.customer_id = input.customerId;
  }
  if (input.closeByUnixTimestamp) {
    payload.close_by = input.closeByUnixTimestamp;
  }

  const virtualAccount = await razorpay.virtualAccounts.create(payload);
  return virtualAccount;
}

/**
 * Retrieves details of a specific virtual account by ID.
 */
export async function fetchVirtualAccount(virtualAccountId: string) {
  const razorpay = getRazorpayClient();
  return await razorpay.virtualAccounts.fetch(virtualAccountId);
}

/**
 * Closes an active virtual account when an order is finalized or cancelled.
 */
export async function closeVirtualAccount(virtualAccountId: string) {
  const razorpay = getRazorpayClient();
  return await razorpay.virtualAccounts.close(virtualAccountId);
}

/**
 * Cryptographically verifies Razorpay webhook signatures against raw request bodies.
 * Uses timing-safe string comparison to prevent timing attacks.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  secretOverride?: string
): boolean {
  const secret = secretOverride || process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    console.warn("Razorpay Webhook Secret is not configured in environment variables.");
    return false;
  }

  if (!rawBody || !signature) {
    return false;
  }

  try {
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signature, "utf8");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
  } catch (err) {
    console.error("Error verifying Razorpay webhook signature:", err);
    return false;
  }
}
