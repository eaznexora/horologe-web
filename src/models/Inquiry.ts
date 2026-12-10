import mongoose, { Schema, Model } from 'mongoose';

export interface IInquiryTimepiece {
  timepieceId?: mongoose.Types.ObjectId;
  slug: string;
  title: string;
  brand?: string;
  reference?: string;
  price?: number;
  image?: string;
}

export interface ISourcingSpecs {
  brandModel: string;
  reference?: string;
  dialColor?: string;
  caseMaterial?: string;
  caseSize?: string;
  strapPreference?: string;
  condition?: string;
  scope?: string;
  targetBudget?: string;
  notes?: string;
}

export interface IValuationDetails {
  valuationRef?: string;
  brand: string;
  model: string;
  condition?: string;
  boxIncluded?: string;
  papersIncluded?: string;
  details?: string;
  photos?: string[];
}

export type InquiryType = 'watch' | 'general' | 'bespoke_sourcing' | 'sell_valuation';

export interface IInquiry {
  _id?: mongoose.Types.ObjectId;
  type: InquiryType;
  dossierRef?: string;
  userId?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  subject?: string;
  message: string;
  timepiece?: IInquiryTimepiece;
  sourcingSpecs?: ISourcingSpecs | null;
  valuationDetails?: IValuationDetails | null;
  status: 'new' | 'in_review' | 'resolved';
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InquiryTimepieceSchema = new Schema<IInquiryTimepiece>(
  {
    timepieceId: { type: Schema.Types.ObjectId, ref: 'Timepiece' },
    slug: { type: String, default: '' },
    title: { type: String, default: '' },
    brand: { type: String, default: '' },
    reference: { type: String, default: '' },
    price: { type: Number, default: 0 },
    image: { type: String, default: '' },
  },
  { _id: false }
);

const SourcingSpecsSchema = new Schema<ISourcingSpecs>(
  {
    brandModel: { type: String, default: '', trim: true },
    reference: { type: String, default: '', trim: true },
    dialColor: { type: String, default: '', trim: true },
    caseMaterial: { type: String, default: '', trim: true },
    caseSize: { type: String, default: '', trim: true },
    strapPreference: { type: String, default: '', trim: true },
    condition: { type: String, default: '', trim: true },
    scope: { type: String, default: '', trim: true },
    targetBudget: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const ValuationDetailsSchema = new Schema<IValuationDetails>(
  {
    valuationRef: { type: String, default: '', trim: true, uppercase: true, index: true },
    brand: { type: String, default: '', trim: true },
    model: { type: String, default: '', trim: true },
    condition: { type: String, default: '', trim: true },
    boxIncluded: { type: String, default: '', trim: true },
    papersIncluded: { type: String, default: '', trim: true },
    details: { type: String, default: '', trim: true },
    photos: { type: [String], default: [] },
  },
  { _id: false }
);

const InquirySchema = new Schema<IInquiry>(
  {
    type: {
      type: String,
      enum: ['watch', 'general', 'bespoke_sourcing', 'sell_valuation'],
      default: 'general',
      index: true,
    },
    dossierRef: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, default: '', trim: true },
    message: { type: String, required: true, trim: true },
    timepiece: { type: InquiryTimepieceSchema, default: null },
    sourcingSpecs: { type: SourcingSpecsSchema, default: null },
    valuationDetails: { type: ValuationDetailsSchema, default: null },
    status: {
      type: String,
      enum: ['new', 'in_review', 'resolved'],
      default: 'new',
      index: true,
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

if (mongoose.models.Inquiry) {
  delete mongoose.models.Inquiry;
}

export const Inquiry: Model<IInquiry> =
  mongoose.model<IInquiry>('Inquiry', InquirySchema);
