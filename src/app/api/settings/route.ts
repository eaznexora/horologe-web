import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getSiteSettings } from '@/models/SiteSettings';
import {
  buildWhatsAppUrl,
  buildTelUrl,
  normalizeInstagramHandle,
} from '@/lib/siteSettingsHelpers';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    await connectToDatabase();
    const settings = await getSiteSettings();

    const resolvedWhatsappUrl = buildWhatsAppUrl(
      settings.footerWhatsapp,
      settings.whatsappUrl
    );
    const resolvedPhoneCallUrl =
      settings.phoneCallUrl?.trim() || buildTelUrl(settings.footerPhone);
    const resolvedInstagramHandle = normalizeInstagramHandle(
      settings.instagramHandle,
      settings.instagramUrl
    );

    return NextResponse.json(
      {
        success: true,
        settings: {
          metaTitle: settings.metaTitle,
          metaDescription: settings.metaDescription,
          metaKeywords: settings.metaKeywords,
          instagramHandle: resolvedInstagramHandle,
          instagramUrl: settings.instagramUrl,
          facebookUrl: settings.facebookUrl,
          whatsappUrl: resolvedWhatsappUrl,
          phoneCallUrl: resolvedPhoneCallUrl,
          twitterUrl: settings.twitterUrl,
          linkedinUrl: settings.linkedinUrl,
          footerPhone: settings.footerPhone,
          footerWhatsapp: settings.footerWhatsapp,
          footerEmail: settings.footerEmail,
          boutiqueAddress:
            settings.boutiqueAddress ||
            'Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001',
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Public Settings API Error:', error);
    return NextResponse.json(
      {
        success: true,
        settings: {
          metaTitle: 'HOROLOGE ROYALE | Certified Luxury Timepieces',
          metaDescription: 'India’s premier certified luxury watch salon.',
          metaKeywords: 'luxury watches, rolex, patek philippe, audemars piguet',
          instagramHandle: '@horologeroyal',
          instagramUrl: 'https://instagram.com/horologeroyal',
          facebookUrl: 'https://facebook.com',
          whatsappUrl: 'https://wa.me/919967589330',
          phoneCallUrl: 'tel:+919967589330',
          twitterUrl: '',
          linkedinUrl: '',
          footerPhone: '+91 99675 89330',
          footerWhatsapp: '+91 99675 89330',
          footerEmail: 'info@horologe.com',
          boutiqueAddress:
            'Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001',
        },
      },
      { status: 200 }
    );
  }
}

