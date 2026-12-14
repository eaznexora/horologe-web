import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getSiteSettings, getBrandLogos } from '@/models/SiteSettings';
import { DEFAULT_BRAND_LOGOS } from '@/lib/brandLogos';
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
    const [settings, brandLogos] = await Promise.all([
      getSiteSettings(),
      getBrandLogos(false),
    ]);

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
          bespokeSourcingWhatsapp: settings.bespokeSourcingWhatsapp || '',
          footerEmail: settings.footerEmail,
          boutiqueAddress:
            settings.boutiqueAddress ||
            'Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001',
          boutiqueLat: settings.boutiqueLat || '18.9313818',
          boutiqueLng: settings.boutiqueLng || '72.832082',
          boutiqueMapUrl:
            settings.boutiqueMapUrl ||
            'https://www.google.com/maps/search/?api=1&query=Horologe%20Royale%20by%20Watch%20Care%2C%20Shop%20No%207A%2C%20Old%20Oriental%20Building%2C%20Mahatma%20Gandhi%20Road%2C%20Fort%2C%20Mumbai%20400001',
          brandLogos: brandLogos.filter((logo) => logo.isActive),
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
          metaDescription: 'India’s premier certified luxury watch boutique.',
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
          bespokeSourcingWhatsapp: '',
          footerEmail: 'info@horologe.com',
          boutiqueAddress:
            'Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001',
          boutiqueLat: '18.9313818',
          boutiqueLng: '72.832082',
          boutiqueMapUrl:
            'https://www.google.com/maps/search/?api=1&query=Horologe%20Royale%20by%20Watch%20Care%2C%20Shop%20No%207A%2C%20Old%20Oriental%20Building%2C%20Mahatma%20Gandhi%20Road%2C%20Fort%2C%20Mumbai%20400001',
          brandLogos: DEFAULT_BRAND_LOGOS,
        },
      },
      { status: 200 }
    );
  }
}

