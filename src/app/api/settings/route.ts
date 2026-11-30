import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getSiteSettings } from '@/models/SiteSettings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    await connectToDatabase();
    const settings = await getSiteSettings();

    return NextResponse.json(
      {
        success: true,
        settings: {
          metaTitle: settings.metaTitle,
          metaDescription: settings.metaDescription,
          metaKeywords: settings.metaKeywords,
          instagramUrl: settings.instagramUrl,
          facebookUrl: settings.facebookUrl,
          whatsappUrl: settings.whatsappUrl,
          phoneCallUrl: settings.phoneCallUrl,
          twitterUrl: settings.twitterUrl,
          linkedinUrl: settings.linkedinUrl,
          footerPhone: settings.footerPhone,
          footerWhatsapp: settings.footerWhatsapp,
          footerEmail: settings.footerEmail,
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
          instagramUrl: 'https://instagram.com',
          facebookUrl: 'https://facebook.com',
          whatsappUrl: 'https://wa.me/919967589330',
          phoneCallUrl: 'tel:+919967589330',
          twitterUrl: '',
          linkedinUrl: '',
          footerPhone: '+91 99675 89330',
          footerWhatsapp: '+91 99675 89330',
          footerEmail: 'info@horologe.com',
        },
      },
      { status: 200 }
    );
  }
}

