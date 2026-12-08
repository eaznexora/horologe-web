import type { Metadata } from "next";
import { connectToDatabase } from "@/lib/mongodb";
import { getSiteSettings } from "@/models/SiteSettings";
import { buildWhatsAppUrl } from "@/lib/siteSettingsHelpers";
import ShippingInformationView from "@/components/shipping/ShippingInformationView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Shipping & Armored Delivery Information | HOROLOGE ROYALE",
  description:
    "Review official high-value armored transit protocols, insured delivery timelines, and handover standards at Horologe Royale by Watch Care (Mumbai, Maharashtra).",
};

export default async function ShippingInformationPage() {
  let initialEmail = "info@horologe.com";
  let initialWhatsapp = "+91 99675 89330";
  let initialWhatsappUrl = "https://wa.me/919967589330";

  try {
    await connectToDatabase();
    const settings = await getSiteSettings();
    if (settings.footerEmail) initialEmail = settings.footerEmail;
    if (settings.footerWhatsapp) initialWhatsapp = settings.footerWhatsapp;
    initialWhatsappUrl = buildWhatsAppUrl(settings.footerWhatsapp, settings.whatsappUrl);
  } catch {
    // Graceful fallback while client component also refreshes /api/settings
  }

  return (
    <ShippingInformationView
      initialEmail={initialEmail}
      initialWhatsapp={initialWhatsapp}
      initialWhatsappUrl={initialWhatsappUrl}
    />
  );
}
