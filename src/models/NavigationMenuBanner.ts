import mongoose, { Schema, Model } from 'mongoose';

export interface INavigationMenuBanner {
  _id?: mongoose.Types.ObjectId;
  key: string; // 'navigation-menu' singleton identifier
  imageUrl: string;
  linkUrl?: string;
  caption?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const NavigationMenuBannerSchema = new Schema<INavigationMenuBanner>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'navigation-menu',
      index: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    linkUrl: {
      type: String,
      default: '',
      trim: true,
    },
    caption: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

if (mongoose.models.NavigationMenuBanner) {
  delete mongoose.models.NavigationMenuBanner;
}

export const NavigationMenuBanner: Model<INavigationMenuBanner> =
  mongoose.models.NavigationMenuBanner ||
  mongoose.model<INavigationMenuBanner>('NavigationMenuBanner', NavigationMenuBannerSchema);
