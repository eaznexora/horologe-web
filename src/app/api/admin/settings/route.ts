import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { SiteSettings, getSiteSettings } from '@/models/SiteSettings';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/adminAuth';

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
        instagramUrl,
        facebookUrl,
        whatsappUrl,
        phoneCallUrl,
        twitterUrl,
        linkedinUrl,
        footerPhone,
        footerWhatsapp,
        footerEmail,
      } = body;

      if (typeof instagramUrl === 'string') settings.instagramUrl = instagramUrl.trim();
      if (typeof facebookUrl === 'string') settings.facebookUrl = facebookUrl.trim();
      if (typeof whatsappUrl === 'string') settings.whatsappUrl = whatsappUrl.trim();
      if (typeof phoneCallUrl === 'string') settings.phoneCallUrl = phoneCallUrl.trim();
      if (typeof twitterUrl === 'string') settings.twitterUrl = twitterUrl.trim();
      if (typeof linkedinUrl === 'string') settings.linkedinUrl = linkedinUrl.trim();
      settings.socialsUpdatedAt = new Date();

      if (typeof footerPhone === 'string') settings.footerPhone = footerPhone.trim();
      if (typeof footerWhatsapp === 'string') settings.footerWhatsapp = footerWhatsapp.trim();
      if (typeof footerEmail === 'string') settings.footerEmail = footerEmail.trim();
      settings.footerUpdatedAt = new Date();
    } else {
      // General full update
      Object.assign(settings, body);
    }

    await settings.save();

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

