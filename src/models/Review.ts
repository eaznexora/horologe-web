import mongoose, { Schema, Model } from 'mongoose';

export interface IReview {
  _id?: mongoose.Types.ObjectId;
  timepieceId: mongoose.Types.ObjectId;
  timepieceSlug?: string;
  userId: mongoose.Types.ObjectId;
  reviewerName: string;
  rating: number; // 1 to 5
  comment: string; // max 1200 chars
  conditionRating: string; // "Excellent", "As Described", "Mint", default "Excellent"
  deliveryRating: string; // "On Time", "White-Glove", "Insured & Prompt", default "On Time"
  experienceRating: string; // "Exceptional", "Very Good", "Seamless", default "Exceptional"
  isVerifiedBuyer: boolean; // default false
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    timepieceId: {
      type: Schema.Types.ObjectId,
      ref: 'Timepiece',
      required: true,
      index: true,
    },
    timepieceSlug: {
      type: String,
      trim: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reviewerName: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
    conditionRating: {
      type: String,
      default: 'Excellent',
      trim: true,
    },
    deliveryRating: {
      type: String,
      default: 'On Time',
      trim: true,
    },
    experienceRating: {
      type: String,
      default: 'Exceptional',
      trim: true,
    },
    isVerifiedBuyer: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Compound unique index: one authentic review per collector account per watch
ReviewSchema.index({ timepieceId: 1, userId: 1 }, { unique: true });

if (mongoose.models.Review) {
  delete mongoose.models.Review;
}

export const Review: Model<IReview> = mongoose.model<IReview>('Review', ReviewSchema);
