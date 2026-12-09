import mongoose, { Schema, Model } from 'mongoose';

export interface ISiteSettings {
  _id?: mongoose.Types.ObjectId;
  key: string; // Singleton identifier: 'global'
  // 1. SEO & Metadata
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  seoUpdatedAt?: Date;
  // 2. Social Channels
  instagramHandle: string;
  instagramUrl: string;
  facebookUrl: string;
  whatsappUrl: string;
  phoneCallUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
  socialsUpdatedAt?: Date;
  // 3. Footer & Boutique Contact Info
  footerPhone: string;
  footerWhatsapp: string;
  bespokeSourcingWhatsapp?: string;
  footerEmail: string;
  boutiqueAddress: string;
  boutiqueLat: string;
  boutiqueLng: string;
  boutiqueMapUrl: string;
  footerUpdatedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'global',
      index: true,
    },
    // SEO
    metaTitle: {
      type: String,
      default: 'HOROLOGE ROYALE | Haute Horlogerie & Pre-Owned Luxury Timepieces',
      trim: true,
    },
    metaDescription: {
      type: String,
      default:
        'Curators of fine mechanical horology. Sourcing, authenticating, and preserving the world’s most storied luxury timepieces.',
      trim: true,
    },
    metaKeywords: {
      type: String,
      default:
        'luxury watches, haute horlogerie, swiss watches, rolex, patek philippe, audemars piguet, mumbai luxury watches',
      trim: true,
    },
    seoUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    // Socials
    instagramHandle: {
      type: String,
      default: '@horologeroyal',
      trim: true,
    },
    instagramUrl: {
      type: String,
      default: 'https://instagram.com/horologeroyal',
      trim: true,
    },
    facebookUrl: {
      type: String,
      default: 'https://facebook.com',
      trim: true,
    },
    whatsappUrl: {
      type: String,
      default: 'https://wa.me/919967589330',
      trim: true,
    },
    phoneCallUrl: {
      type: String,
      default: 'tel:+919967589330',
      trim: true,
    },
    twitterUrl: {
      type: String,
      default: '',
      trim: true,
    },
    linkedinUrl: {
      type: String,
      default: '',
      trim: true,
    },
    socialsUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    // Footer Contact Strip
    footerPhone: {
      type: String,
      default: '+91 99675 89330',
      trim: true,
    },
    footerWhatsapp: {
      type: String,
      default: '+91 99675 89330',
      trim: true,
    },
    bespokeSourcingWhatsapp: {
      type: String,
      default: '',
      trim: true,
    },
    footerEmail: {
      type: String,
      default: 'info@horologe.com',
      trim: true,
    },
    boutiqueAddress: {
      type: String,
      default:
        'Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001',
      trim: true,
    },
    boutiqueLat: {
      type: String,
      default: '18.9313818',
      trim: true,
    },
    boutiqueLng: {
      type: String,
      default: '72.832082',
      trim: true,
    },
    boutiqueMapUrl: {
      type: String,
      default:
        'https://www.google.com/maps/search/?api=1&query=Horologe%20Royale%20by%20Watch%20Care%2C%20Shop%20No%207A%2C%20Old%20Oriental%20Building%2C%20Mahatma%20Gandhi%20Road%2C%20Fort%2C%20Mumbai%20400001',
      trim: true,
    },
    footerUpdatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

if (mongoose.models.SiteSettings) {
  delete mongoose.models.SiteSettings;
}

export const SiteSettings: Model<ISiteSettings> =
  mongoose.model<ISiteSettings>('SiteSettings', SiteSettingsSchema);

/**
 * Singleton fetcher ensuring default global settings exist.
 */
export async function getSiteSettings(): Promise<ISiteSettings> {
  let settings = await SiteSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await SiteSettings.create({ key: 'global' });
  }
  return settings.toObject() as ISiteSettings;
}

