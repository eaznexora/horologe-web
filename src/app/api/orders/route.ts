import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { Order } from '@/models/Order';
import { User } from '@/models/User';
import { Timepiece } from '@/models/Timepiece';
import { AbandonedCheckout } from '@/models/AbandonedCheckout';
import { verifyUserToken, signUserToken, setSessionCookie, hashPassword, SESSION_COOKIE_NAME } from '@/lib/auth';
import { ensureOrderInvoice } from '@/lib/invoice';

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    // Check optional authenticated user session
    let authenticatedUserId: mongoose.Types.ObjectId | null = null;
    try {
      const cookieStore = await cookies();
      const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
      if (token) {
        const payload = await verifyUserToken(token);
        if (payload?.id && mongoose.Types.ObjectId.isValid(payload.id)) {
          authenticatedUserId = new mongoose.Types.ObjectId(payload.id);
        }
      }
    } catch {
      // Guest order
    }

    const body = await req.json();
    const {
      customerSnapshot,
      customerGstin,
      customerPan,
      items,
      shippingAddress,
      billingAddress,
      billingSameAsShipping,
      financials,
      paymentGateway,
    } = body;

    if (!customerSnapshot?.name || !customerSnapshot?.email || !customerSnapshot?.phone) {
      return NextResponse.json(
        { success: false, error: 'Full collector contact details (name, email, phone) are required.' },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one certified timepiece must be present in the order.' },
        { status: 400 }
      );
    }

    if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.phone) {
      return NextResponse.json(
        { success: false, error: 'Complete delivery destination address is required.' },
        { status: 400 }
      );
    }

    // KYC & Tax Identification Validation: PAN is mandatory if GSTIN is not provided
    const cleanGstin = customerGstin ? String(customerGstin).trim().toUpperCase() : '';
    let cleanPan = customerPan ? String(customerPan).trim().toUpperCase() : '';
    const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (!cleanGstin) {
      if (!cleanPan) {
        return NextResponse.json(
          { success: false, error: 'PAN Number is mandatory when GSTIN is not provided.' },
          { status: 400 }
        );
      }
      if (!PAN_REGEX.test(cleanPan)) {
        return NextResponse.json(
          { success: false, error: 'Invalid PAN Number format. Must be 10 characters (e.g. ABCDE1234F).' },
          { status: 400 }
        );
      }
    } else {
      if (!GSTIN_REGEX.test(cleanGstin)) {
        return NextResponse.json(
          { success: false, error: 'Invalid GSTIN format. Must be 15 characters (e.g. 27ABCDE1234F1Z5).' },
          { status: 400 }
        );
      }
      // If PAN was not provided explicitly, auto-derive from embedded characters 2..12 in GSTIN
      if (!cleanPan && cleanGstin.length === 15) {
        const derivedPan = cleanGstin.substring(2, 12);
        if (PAN_REGEX.test(derivedPan)) {
          cleanPan = derivedPan;
        }
      } else if (cleanPan && !PAN_REGEX.test(cleanPan)) {
        return NextResponse.json(
          { success: false, error: 'Invalid PAN Number format. Must be 10 characters (e.g. ABCDE1234F).' },
          { status: 400 }
        );
      }
    }

    // Normalize items
    const normalizedItems = items.map((it: any) => ({
      timepieceId: it.timepieceId && mongoose.Types.ObjectId.isValid(it.timepieceId)
        ? new mongoose.Types.ObjectId(it.timepieceId)
        : new mongoose.Types.ObjectId(),
      name: it.name || 'Certified Luxury Timepiece',
      brand: it.brand || 'Horologe Royale Master Selection',
      model: it.model || it.name || 'Timepiece',
      reference: it.reference || it.slug || 'HR-REF-VAULT',
      price: Number(it.price) || 0,
      image: it.image || '/assets/admin-hero-watch.jpg',
      hsnCode: it.hsnCode || '910121',
      quantity: Number(it.quantity) || 1,
      caseSize: it.caseSize || '',
      year: it.year || '',
    }));

    // Normalize delivery destination and billing
    const resolvedShipping = {
      name: shippingAddress.name?.trim() || customerSnapshot.name.trim(),
      line1: shippingAddress.line1.trim(),
      line2: shippingAddress.line2?.trim() || '',
      city: shippingAddress.city.trim(),
      state: shippingAddress.state?.trim() || 'Maharashtra',
      postalCode: shippingAddress.postalCode?.trim() || '400001',
      country: shippingAddress.country?.trim() || 'India',
      phone: shippingAddress.phone?.trim() || customerSnapshot.phone.trim(),
    };

    const isBillingSame = billingSameAsShipping !== false;
    const resolvedBilling = isBillingSame
      ? {
          ...resolvedShipping,
          name: billingAddress?.name?.trim() || resolvedShipping.name,
        }
      : {
          name: billingAddress?.name?.trim() || customerSnapshot.name.trim(),
          line1: billingAddress?.line1?.trim() || resolvedShipping.line1,
          line2: billingAddress?.line2?.trim() || '',
          city: billingAddress?.city?.trim() || resolvedShipping.city,
          state: billingAddress?.state?.trim() || resolvedShipping.state,
          postalCode: billingAddress?.postalCode?.trim() || resolvedShipping.postalCode,
          country: billingAddress?.country?.trim() || 'India',
          phone: billingAddress?.phone?.trim() || customerSnapshot.phone.trim(),
        };

    const normalizedEmail = customerSnapshot.email.toLowerCase().trim();

    // Verify collector governance status and resolve or auto-enroll Collector Account
    let orderUser: any = null;
    if (authenticatedUserId) {
      orderUser = await User.findById(authenticatedUserId);
      if (orderUser && orderUser.status === 'blocked') {
        return NextResponse.json(
          { success: false, error: 'Your collector privileges have been suspended by the Salon Directorate. Timepiece reservations are locked.' },
          { status: 403 }
        );
      }
    } else {
      orderUser = await User.findOne({ email: normalizedEmail });
      if (orderUser && orderUser.status === 'blocked') {
        return NextResponse.json(
          { success: false, error: 'This collector account has been suspended by the Salon Directorate. Timepiece reservations are locked.' },
          { status: 403 }
        );
      }
    }

    // Auto-create Collector Vault Account if none exists
    if (!orderUser) {
      try {
        const randomSecret = typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const passwordHash = await hashPassword(randomSecret);

        orderUser = await User.create({
          name: customerSnapshot.name.trim(),
          email: normalizedEmail,
          phone: customerSnapshot.phone.trim(),
          passwordHash,
          role: 'customer',
          status: 'active',
          country: resolvedShipping.country || 'India',
          addresses: [
            {
              tag: 'Primary Vault Residence',
              isDefault: true,
              name: resolvedShipping.name,
              line1: resolvedShipping.line1,
              line2: resolvedShipping.line2,
              city: resolvedShipping.city,
              state: resolvedShipping.state,
              postalCode: resolvedShipping.postalCode,
              country: resolvedShipping.country,
              phone: resolvedShipping.phone,
            },
          ],
          wishlist: [],
        });
      } catch (userCreateErr) {
        console.error('Error auto-enrolling collector during order creation:', userCreateErr);
        orderUser = await User.findOne({ email: normalizedEmail });
      }
    } else {
      // Sync phone and address to existing profile if empty
      let updatedUser = false;
      if (!orderUser.phone && customerSnapshot.phone) {
        orderUser.phone = customerSnapshot.phone.trim();
        updatedUser = true;
      }
      if (!Array.isArray(orderUser.addresses) || orderUser.addresses.length === 0) {
        orderUser.addresses = [
          {
            tag: 'Primary Vault Residence',
            isDefault: true,
            name: resolvedShipping.name,
            line1: resolvedShipping.line1,
            line2: resolvedShipping.line2,
            city: resolvedShipping.city,
            state: resolvedShipping.state,
            postalCode: resolvedShipping.postalCode,
            country: resolvedShipping.country,
            phone: resolvedShipping.phone,
          },
        ];
        updatedUser = true;
      }
      if (updatedUser) {
        await orderUser.save();
      }
    }

    if (orderUser?._id) {
      authenticatedUserId = orderUser._id;

      // Auto-login buyer by issuing session JWT & setting session cookie
      try {
        const sessionToken = await signUserToken({
          id: orderUser._id.toString(),
          email: orderUser.email,
          role: orderUser.role || 'customer',
        });
        await setSessionCookie(sessionToken);
      } catch (cookieErr) {
        console.error('Error setting session cookie in POST /api/orders:', cookieErr);
      }
    }

    // Generate bespoke order reference
    const timestampStr = Date.now().toString(36).toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `HR-VAULT-${timestampStr}-${randomSuffix}`;

    // Normalize financials
    const subtotal = Number(financials?.subtotal) || normalizedItems.reduce((acc: number, cur: any) => acc + cur.price, 0);
    const tax = Number(financials?.tax) || 0;
    const discountAmount = Number(financials?.discountAmount) || 0;
    const tcsAmount = Number(financials?.tcsAmount) || 0;
    const totalAmount = Number(financials?.totalAmount) || Math.max(0, subtotal - discountAmount) + tax + tcsAmount;

    const newOrder = new Order({
      orderNumber,
      customerGstin: cleanGstin,
      customerPan: cleanPan,
      userId: authenticatedUserId,
      customerSnapshot: {
        name: customerSnapshot.name.trim(),
        email: customerSnapshot.email.trim().toLowerCase(),
        phone: customerSnapshot.phone.trim(),
      },
      items: normalizedItems,
      shippingAddress: resolvedShipping,
      billingAddress: resolvedBilling,
      financials: {
        subtotal,
        tax,
        discountAmount,
        tcsAmount,
        totalAmount,
        currency: 'INR',
      },
      paymentGateway: {
        gateway: paymentGateway?.gateway || 'razorpay',
        razorpayOrderId: paymentGateway?.razorpayOrderId || `order_${Date.now()}`,
        razorpayPaymentId: paymentGateway?.razorpayPaymentId || `pay_${Date.now()}`,
        paymentStatus: paymentGateway?.paymentStatus || 'captured',
      },
      fulfillmentStatus: 'Processing',
    });

    await newOrder.save();

    // Mark purchased timepiece(s) as Sold in MongoDB so they cannot be double-purchased
    try {
      for (const item of normalizedItems) {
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
    } catch (stockErr) {
      console.error('Error marking purchased timepiece as sold:', stockErr);
    }

    // Auto-generate official sequential Tax Invoice immediately
    try {
      await ensureOrderInvoice(newOrder);
    } catch (invoiceErr) {
      console.error('Error auto-generating tax invoice for order:', invoiceErr);
    }

    // Mark matching abandoned checkouts as recovered
    try {
      const matchCriteria: Array<Record<string, unknown>> = [
        { customerEmail: customerSnapshot.email.trim().toLowerCase() },
      ];
      if (authenticatedUserId) {
        matchCriteria.push({ userId: authenticatedUserId });
      }
      await AbandonedCheckout.updateMany(
        {
          $or: matchCriteria,
          status: 'abandoned',
        },
        {
          $set: {
            status: 'recovered',
            lastActiveAt: new Date(),
          },
        }
      );
    } catch (checkoutErr) {
      console.error('Error recovering abandoned checkout records:', checkoutErr);
    }

    // If authenticated and user has no phone set yet, auto-sync
    if (authenticatedUserId) {
      try {
        await User.findByIdAndUpdate(authenticatedUserId, {
          $set: {
            phone: customerSnapshot.phone.trim(),
          },
        });
      } catch (err) {
        console.error('Error auto-syncing phone to user profile:', err);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Vault order successfully created and recorded.',
      order: newOrder,
      user: orderUser ? {
        id: orderUser._id.toString(),
        name: orderUser.name,
        email: orderUser.email,
        phone: orderUser.phone,
      } : null,
    }, { status: 201 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to finalize vault order';
    console.error('[API_ORDERS_POST_ERROR]:', error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get('orderNumber');
    const orderId = searchParams.get('id');

    if (!orderNumber && !orderId) {
      return NextResponse.json(
        { success: false, error: 'orderNumber or id parameter is required.' },
        { status: 400 }
      );
    }

    const query: any = {};
    if (orderNumber) query.orderNumber = orderNumber;
    else if (orderId && mongoose.Types.ObjectId.isValid(orderId)) query._id = orderId;

    const order = await Order.findOne(query).lean();
    if (!order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    const isPaid =
      order.paymentStatus === 'PAID' ||
      order.paymentGateway?.paymentStatus === 'captured';

    return NextResponse.json({
      success: true,
      order: {
        orderNumber: order.orderNumber,
        invoiceNumber: order.invoiceNumber,
        paymentStatus: isPaid ? 'PAID' : (order.paymentStatus || 'PENDING'),
        orderStatus: isPaid ? 'CONFIRMED' : (order.orderStatus || 'PENDING'),
        fulfillmentStatus: order.fulfillmentStatus || 'Processing',
        utrNumber: order.utrNumber || (order.paymentGateway as any)?.utrNumber || '',
        paidAt: order.paidAt,
        totalAmount: order.financials?.totalAmount || 0,
        customerName: order.customerSnapshot?.name,
        virtualAccountStatus: order.virtualAccountStatus || 'active',
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to retrieve order';
    console.error('[API_ORDERS_GET_ERROR]:', error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}


