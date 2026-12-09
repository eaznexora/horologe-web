import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { SiteSettings, getSiteSettings } from '@/models/SiteSettings';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';
import {
  buildWhatsAppUrl,
  buildTelUrl,
  sanitizePhoneDigits,
  normalizeInstagramHandle,
} from '@/lib/siteSettingsHelpers';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: 'Unauthenticated.' }, { status: 401 });
    }

    const session = await verifyAdminToken(token);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Invalid admin session.' }, { status: 401 });
    }

    await connectToDatabase();
    const settings = await getSiteSettings();

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error: any) {
    console.error('Get Settings Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve site settings.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: 'Unauthenticated.' }, { status: 401 });
    }

    const session = await verifyAdminToken(token);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Invalid admin session.' }, { status: 401 });
    }

    // Check permission: super_admin or staff_admin with 'settings' permission
    if (session.role !== 'super_admin' && !session.permissions?.includes('settings')) {
      return NextResponse.json(
        { success: false, error: 'Permission denied. Settings access required.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const body = await req.json().catch(() => ({}));
    const { section } = body;

    let settings = await SiteSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await SiteSettings.create({ key: 'global' });
    }

    if (section === 'seo') {
      const { metaTitle, metaDescription, metaKeywords } = body;
      if (typeof metaTitle === 'string') settings.metaTitle = metaTitle.trim();
      if (typeof metaDescription === 'string') settings.metaDescription = metaDescription.trim();
      if (typeof metaKeywords === 'string') settings.metaKeywords = metaKeywords.trim();
      settings.seoUpdatedAt = new Date();
    } else if (section === 'socials_footer') {
      const {
        instagramHandle,
        instagramUrl,
        facebookUrl,
        whatsappUrl,
        phoneCallUrl,
        phoneCallUrlOverridden,
        twitterUrl,
        linkedinUrl,
        footerPhone,
        footerWhatsapp,
        bespokeSourcingWhatsapp,
        footerEmail,
        boutiqueAddress,
        boutiqueLat,
        boutiqueLng,
        boutiqueMapUrl,
      } = body;

      if (typeof instagramUrl === 'string') settings.instagramUrl = instagramUrl.trim();
      if (typeof instagramHandle === 'string') {
        settings.instagramHandle = normalizeInstagramHandle(
          instagramHandle,
          settings.instagramUrl
        );
      }
      if (typeof facebookUrl === 'string') settings.facebookUrl = facebookUrl.trim();
      if (typeof twitterUrl === 'string') settings.twitterUrl = twitterUrl.trim();
      if (typeof linkedinUrl === 'string') settings.linkedinUrl = linkedinUrl.trim();

      if (typeof footerPhone === 'string') settings.footerPhone = footerPhone.trim();
      if (typeof footerWhatsapp === 'string') settings.footerWhatsapp = footerWhatsapp.trim();
      if (typeof bespokeSourcingWhatsapp === 'string') {
        settings.bespokeSourcingWhatsapp = bespokeSourcingWhatsapp.trim();
      }
      if (typeof footerEmail === 'string') settings.footerEmail = footerEmail.trim();
      if (typeof boutiqueAddress === 'string') {
        settings.boutiqueAddress = boutiqueAddress.trim();
      }
      if (typeof boutiqueLat === 'string') {
        settings.boutiqueLat = boutiqueLat.trim() || '18.9313818';
      }
      if (typeof boutiqueLng === 'string') {
        settings.boutiqueLng = boutiqueLng.trim() || '72.832082';
      }
      if (typeof boutiqueMapUrl === 'string') {
        settings.boutiqueMapUrl = boutiqueMapUrl.trim();
      }

      // Auto-sync whatsappUrl strictly from footerWhatsapp digits when digits are present
      const waDigits = sanitizePhoneDigits(settings.footerWhatsapp);
      if (waDigits.length >= 6) {
        settings.whatsappUrl = `https://wa.me/${waDigits}`;
      } else if (typeof whatsappUrl === 'string' && whatsappUrl.trim()) {
        settings.whatsappUrl = buildWhatsAppUrl(null, whatsappUrl);
      }

      // Auto-sync tel: link from footerPhone unless explicitly overridden
      if (phoneCallUrlOverridden && typeof phoneCallUrl === 'string' && phoneCallUrl.trim()) {
        settings.phoneCallUrl = phoneCallUrl.trim();
      } else if (settings.footerPhone && sanitizePhoneDigits(settings.footerPhone).length >= 6) {
        settings.phoneCallUrl = buildTelUrl(settings.footerPhone);
      } else if (typeof phoneCallUrl === 'string') {
        settings.phoneCallUrl = phoneCallUrl.trim();
      }

      settings.socialsUpdatedAt = new Date();
      settings.footerUpdatedAt = new Date();
    } else {
      // General full update
      Object.assign(settings, body);
    }

    await settings.save();

    try {
      revalidatePath('/contact');
      revalidatePath('/concierge');
      revalidatePath('/shipping-information');
      revalidatePath('/', 'layout');
    } catch {
      // ignore revalidation errors in non-request contexts
    }

    return NextResponse.json({
      success: true,
      message: 'Maison site settings saved and published successfully.',
      settings,
    });
  } catch (error: any) {
    console.error('Save Settings Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save settings.' },
      { status: 500 }
    );
  }
}

