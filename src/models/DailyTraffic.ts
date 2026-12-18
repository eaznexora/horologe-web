import mongoose, { Schema, Model } from 'mongoose';

export interface IDailyTraffic {
  date: string; // "YYYY-MM-DD" in IST
  month: string; // "YYYY-MM" in IST
  year: number;
  pageViews: number;
  uniqueSessions: string[];
  loggedInSessions: string[];
  guestSessions: string[];
  updatedAt: Date;
}

const DailyTrafficSchema = new Schema<IDailyTraffic>(
  {
    date: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    month: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    year: {
      type: Number,
      required: true,
      index: true,
    },
    pageViews: {
      type: Number,
      default: 0,
    },
    uniqueSessions: {
      type: [String],
      default: [],
    },
    loggedInSessions: {
      type: [String],
      default: [],
    },
    guestSessions: {
      type: [String],
      default: [],
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

if (mongoose.models.DailyTraffic) {
  delete mongoose.models.DailyTraffic;
}

export const DailyTraffic: Model<IDailyTraffic> =
  mongoose.model<IDailyTraffic>('DailyTraffic', DailyTrafficSchema);
