import mongoose, { Schema, Model } from 'mongoose';

export interface IAdminNotificationState {
  _id?: mongoose.Types.ObjectId;
  key: string;
  lastSeenAt: Date;
  readItemIds: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const AdminNotificationStateSchema = new Schema<IAdminNotificationState>(
  {
    key: { type: String, required: true, unique: true, default: 'global_admin' },
    lastSeenAt: { type: Date, default: () => new Date(0) },
    readItemIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

if (mongoose.models.AdminNotificationState) {
  delete mongoose.models.AdminNotificationState;
}

export const AdminNotificationState: Model<IAdminNotificationState> =
  mongoose.model<IAdminNotificationState>('AdminNotificationState', AdminNotificationStateSchema);

