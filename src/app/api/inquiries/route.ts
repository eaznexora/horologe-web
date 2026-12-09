import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { cookies } from 'next/headers';
import { connectToDatabase } from '@/lib/mongodb';
import { Inquiry, InquiryType, ISourcingSpecs } from '@/models/Inquiry';
import { verifyUserToken, SESSION_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function generateUniqueDossierRef(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `HR-SRC-${year}-`;
  const existingForYear = await Inquiry.find({
    type: 'bespoke_sourcing',
    dossierRef: { $regex: `^HR-SRC-${year}-\\d+$` },
  })
    .select('dossierRef')
    .lean();

  let maxSeq = 0;
  for (const item of existingForYear) {
    if (item.dossierRef && item.dossierRef.startsWith(prefix)) {
      const seq = parseInt(item.dossierRef.slice(prefix.length), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  let nextNumber = maxSeq + 1;
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `${prefix}${String(nextNumber).padStart(4, '0')}`;
    const exists = await Inquiry.exists({ dossierRef: candidate });
    if (!exists) return candidate;
    nextNumber += 1;
  }

  return `${prefix}${String(Date.now()).slice(-4)}`;
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    // Check optional active user session to link inquiry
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
      // Guest inquiry
    }

    const body = await req.json();
    const { name, email, phone, subject, message, type, timepiece, sourcingSpecs } = body;

    // Strict validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Full collector name is required.' },
        { status: 400 }
      );
    }

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Valid client email address is required.' },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== 'string' || !phone.trim() || phone.trim().length < 8) {
      return NextResponse.json(
        { success: false, error: 'Valid contact telephone number is required.' },
        { status: 400 }
      );
    }

    const inquiryType: InquiryType =
      type === 'bespoke_sourcing'
        ? 'bespoke_sourcing'
        : type === 'watch'
          ? 'watch'
          : 'general';

    let formattedSourcingSpecs: ISourcingSpecs | null = null;
    let dossierRef: string | undefined;

    if (inquiryType === 'bespoke_sourcing') {
      const brandModel = String(
        sourcingSpecs?.brandModel || timepiece?.title || ''
      ).trim();

      if (!brandModel) {
        return NextResponse.json(
          { success: false, error: 'Desired timepiece brand & model is required.' },
          { status: 400 }
        );
      }

      formattedSourcingSpecs = {
        brandModel,
        reference: String(sourcingSpecs?.reference || '').trim(),
        dialColor: String(sourcingSpecs?.dialColor || '').trim(),
        caseMaterial: String(sourcingSpecs?.caseMaterial || '').trim(),
        caseSize: String(sourcingSpecs?.caseSize || '').trim(),
        strapPreference: String(sourcingSpecs?.strapPreference || '').trim(),
        condition: String(sourcingSpecs?.condition || '').trim(),
        scope: String(sourcingSpecs?.scope || '').trim(),
        targetBudget: String(sourcingSpecs?.targetBudget || '').trim(),
        notes: String(sourcingSpecs?.notes || '').trim(),
      };

      dossierRef = await generateUniqueDossierRef();
    }

    const resolvedMessage =
      typeof message === 'string' && message.trim()
        ? message.trim()
        : formattedSourcingSpecs
          ? `Bespoke Sourcing Dossier for ${formattedSourcingSpecs.brandModel}${
              formattedSourcingSpecs.reference
                ? ` (Ref. ${formattedSourcingSpecs.reference})`
                : ''
            }`
          : '';

    if (!resolvedMessage) {
      return NextResponse.json(
        { success: false, error: 'Inquiry message or request details are required.' },
        { status: 400 }
      );
    }

    let formattedTimepiece = null;
    if ((inquiryType === 'watch' || inquiryType === 'bespoke_sourcing') && timepiece) {
      formattedTimepiece = {
        timepieceId:
          timepiece.timepieceId && mongoose.Types.ObjectId.isValid(timepiece.timepieceId)
            ? new mongoose.Types.ObjectId(timepiece.timepieceId)
            : undefined,
        slug: timepiece.slug?.trim() || '',
        title: timepiece.title?.trim() || 'Certified Luxury Timepiece',
        brand: timepiece.brand?.trim() || 'Horologe Royale Master Selection',
        reference: timepiece.reference?.trim() || 'HR-VAULT',
        price: Number(timepiece.price) || 0,
        image: timepiece.image?.trim() || '/assets/Rolex Daytona.png',
      };
    }

    const newInquiry = new Inquiry({
      type: inquiryType,
      dossierRef,
      userId: authenticatedUserId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      subject:
        subject?.trim() ||
        (inquiryType === 'bespoke_sourcing'
          ? `Bespoke Sourcing Dossier: ${formattedSourcingSpecs?.brandModel || 'Timepiece'}`
          : inquiryType === 'watch'
            ? `Timepiece Inquiry: ${formattedTimepiece?.title || 'Watch'}`
            : 'Private Concierge Request'),
      message: resolvedMessage,
      timepiece: formattedTimepiece,
      sourcingSpecs: formattedSourcingSpecs,
      status: 'new',
    });

    await newInquiry.save();

    return NextResponse.json(
      {
        success: true,
        dossierRef,
        message: 'Your inquiry has been received by the Private Boutique Concierge.',
        inquiry: newInquiry,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to transmit inquiry';
    console.error('[API_INQUIRIES_POST_ERROR]:', error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
