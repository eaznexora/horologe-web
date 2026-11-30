import mongoose, { Schema, Model } from 'mongoose';

export interface IOrderItem {
  timepieceId: mongoose.Types.ObjectId;
  name: string;
  brand: string;
  model: string;
  reference: string;
  price: number;
  image: string;
  hsnCode?: string;
  quantity?: number;
  caseSize?: string;
  year?: string;
}

export interface IOrderAddress {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export type IOrderShippingAddress = IOrderAddress;
export type IOrderBillingAddress = IOrderAddress;

export interface IOrderFinancials {
  subtotal: number;
  tax: number;
  totalAmount: number;
  currency: string;
  discountAmount?: number;
  tcsAmount?: number;
  taxableAmount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
}

export interface IOrderPaymentGateway {
  gateway: string; // "razorpay"
  method?: string; // "bank_transfer_rtgs_neft" | "card" | "upi"
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpayVirtualAccountId?: string;
  virtualAccountDetails?: {
    accountNumber?: string;
    ifsc?: string;
    bankName?: string;
    beneficiaryName?: string;
  };
  paymentStatus: 'pending' | 'captured' | 'failed';
}

export interface IOrder {
  _id?: mongoose.Types.ObjectId;
  orderNumber: string; // e.g. "HR-2026-XXXX"
  invoiceNumber?: string; // Sequential numeric or formatted e.g. "57", "58"
  invoiceDate?: Date;
  customerGstin?: string;
  customerPan?: string;
  userId?: mongoose.Types.ObjectId;
  customerSnapshot: {
    name: string;
    email: string;
    phone: string;
  };
  items: IOrderItem[];
  shippingAddress: IOrderShippingAddress;
  billingAddress?: IOrderBillingAddress;
  financials: IOrderFinancials;
  paymentGateway: IOrderPaymentGateway;
  fulfillmentStatus: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    timepieceId: { type: Schema.Types.ObjectId, ref: 'Timepiece' },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    model: { type: String, default: '' },
    reference: { type: String, default: '' },
    price: { type: Number, required: true },
    image: { type: String, default: '/logo.png' },
    hsnCode: { type: String, default: '910121' },
    quantity: { type: Number, default: 1 },
    caseSize: { type: String, default: '' },
    year: { type: String, default: '' },
  },
  { _id: false }
);

const ShippingAddressSchema = new Schema<IOrderShippingAddress>(
  {
    name: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: 'India' },
    phone: { type: String, required: true },
  },
  { _id: false }
);

const FinancialsSchema = new Schema<IOrderFinancials>(
  {
    subtotal: { type: Number, required: true },
    tax: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    discountAmount: { type: Number, default: 0 },
    tcsAmount: { type: Number, default: 0 },
    taxableAmount: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
  },
  { _id: false }
);

const PaymentGatewaySchema = new Schema<IOrderPaymentGateway>(
  {
    gateway: { type: String, default: 'razorpay' },
    method: { type: String, default: 'bank_transfer_rtgs_neft' },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpayVirtualAccountId: { type: String },
    virtualAccountDetails: {
      accountNumber: { type: String },
      ifsc: { type: String },
      bankName: { type: String },
      beneficiaryName: { type: String },
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'captured', 'failed'],
      default: 'pending',
    },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    invoiceNumber: { type: String, sparse: true, index: true },
    invoiceDate: { type: Date },
    customerGstin: { type: String, default: '' },
    customerPan: { type: String, default: '' },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    customerSnapshot: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
    },
    items: [OrderItemSchema],
    shippingAddress: { type: ShippingAddressSchema, required: true },
    billingAddress: { type: ShippingAddressSchema, default: null },
    financials: { type: FinancialsSchema, required: true },
    paymentGateway: { type: PaymentGatewaySchema, default: () => ({}) },
    fulfillmentStatus: {
      type: String,
      enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Processing',
    },
  },
  { timestamps: true }
);

// Delete existing compiled model in development if schema was cached
if (mongoose.models.Order) {
  delete mongoose.models.Order;
}

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);

