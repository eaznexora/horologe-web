import mongoose, { Schema, Model } from 'mongoose';

export interface IActiveVisitor {
  sessionId: string;
  isAuthenticated: boolean;
  userId?: string;
  userName?: string;
  userEmail?: string;
  currentPath: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
  lastSeenAt: Date;
}

const ActiveVisitorSchema = new Schema<IActiveVisitor>(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    isAuthenticated: {
      type: Boolean,
      default: false,
      index: true,
    },
    userId: {
      type: String,
      default: '',
      trim: true,
    },
    userName: {
      type: String,
      default: '',
      trim: true,
    },
    userEmail: {
      type: String,
      default: '',
      trim: true,
    },
    currentPath: {
      type: String,
      default: '/',
      trim: true,
    },
    deviceType: {
      type: String,
      enum: ['Desktop', 'Mobile', 'Tablet'],
      default: 'Desktop',
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
      expires: 120, // MongoDB TTL index: auto-prune after 120 seconds of inactivity
    },
  },
  {
    timestamps: false,
  }
);

if (mongoose.models.ActiveVisitor) {
  delete mongoose.models.ActiveVisitor;
}

export const ActiveVisitor: Model<IActiveVisitor> =
  mongoose.model<IActiveVisitor>('ActiveVisitor', ActiveVisitorSchema);
