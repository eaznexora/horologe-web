import mongoose from 'mongoose';
import { Order, IOrder } from '@/models/Order';

export interface SupplierConfig {
  companyName: string;
  proprietorship: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  postalCode: string;
  mobile: string;
  gstin: string;
  pan: string;
  email: string;
  website: string;
  logoUrl: string;
  sealUrl: string;
}

export interface BankConfig {
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  branch: string;
}

export const INVOICE_CONFIG: {
  supplier: SupplierConfig;
  bank: BankConfig;
  defaultHsn: string;
  startingInvoiceNumber: number;
} = {
  supplier: {
    companyName: 'HOROLOGE ROYALE',
    proprietorship: 'Proprietorship of Mr. Ibraheem Merchant',
    tagline: 'Haute Horlogerie & Certified Luxury Vault',
    address: 'Stall No.22, Ground Floor, Plot 65, Orientel Building, Mahatma Gandhi Road, Hutatma Chowk Fort',
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: '27',
    postalCode: '400001',
    mobile: '9008733433',
    gstin: '27CMVPM3742G2ZJ',
    pan: 'CMVPM3742G',
    email: 'concierge@horologe.com',
    website: 'https://horologe.com',
    logoUrl: '/logo.png',
    sealUrl: '/assets/authentic.png',
  },
  bank: {
    bankName: 'HDFC BANK',
    accountName: 'HOROLOGE ROYALE',
    accountNumber: '50200075707131',
    ifscCode: 'HDFC0000060',
    branch: 'FORT',
  },
  defaultHsn: '910121',
  startingInvoiceNumber: 57,
};

/**
 * Converts a numeric amount into words in the Indian Numbering System (Lakhs & Crores).
 * e.g. 108900 -> "One Lakh Eight Thousand and Nine Hundred Rupees Only"
 */
export function numberToIndianWords(num: number): string {
  if (num === 0 || isNaN(num) || !isFinite(num)) return 'Zero Rupees Only';

  const a = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];

  const b = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  function convertHundreds(n: number): string {
    let str = '';
    if (n > 99) {
      str += a[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n > 19) {
      str += b[Math.floor(n / 10)] + (n % 10 > 0 ? ' ' + a[n % 10] : '');
    } else if (n > 0) {
      str += a[n];
    }
    return str.trim();
  }

  const integerPart = Math.floor(Math.abs(num));
  const decimalPart = Math.round((Math.abs(num) - integerPart) * 100);

  let remaining = integerPart;
  let words = '';

  // Crores (1,00,00,000)
  if (remaining >= 10000000) {
    const crores = Math.floor(remaining / 10000000);
    words += convertHundreds(crores) + ' Crore ';
    remaining %= 10000000;
  }

  // Lakhs (1,00,000)
  if (remaining >= 100000) {
    const lakhs = Math.floor(remaining / 100000);
    words += convertHundreds(lakhs) + ' Lakh ';
    remaining %= 100000;
  }

  // Thousands (1,000)
  if (remaining >= 1000) {
    const thousands = Math.floor(remaining / 1000);
    words += convertHundreds(thousands) + ' Thousand ';
    remaining %= 1000;
  }

  // Hundreds & Remaining
  if (remaining > 0) {
    if (words !== '' && !words.endsWith('and ')) {
      // Optional connector
      const hundredPart = convertHundreds(remaining);
      if (remaining < 100) {
        words += 'and ' + hundredPart;
      } else {
        words += hundredPart;
      }
    } else {
      words += convertHundreds(remaining);
    }
  }

  words = words.trim();
  if (!words) words = 'Zero';

  let result = words + ' Rupees';
  if (decimalPart > 0) {
    result += ' and ' + convertHundreds(decimalPart) + ' Paise';
  }
  result += ' Only';

  return result.replace(/\s+/g, ' ');
}

/**
 * Determines whether a destination state is intra-state (Maharashtra) or inter-state.
 */
export function isIntraState(destinationState?: string): boolean {
  if (!destinationState) return true; // default intra-state
  const clean = destinationState.trim().toLowerCase();
  return clean === 'maharashtra' || clean === 'mh' || clean === '27';
}

/**
 * Idempotently assigns the next sequential numeric invoiceNumber (starting from 57)
 * and invoiceDate to an order and updates MongoDB.
 */
export async function ensureOrderInvoice(orderOrId: any): Promise<{
  invoiceNumber: string;
  invoiceDate: Date;
}> {
  let order = orderOrId;
  if (!order || typeof order === 'string' || order instanceof mongoose.Types.ObjectId) {
    order = await Order.findById(orderOrId);
  }

  if (!order) {
    throw new Error('Order not found when generating invoice.');
  }

  // 1. If order already has an assigned invoiceNumber, return it
  if (order.invoiceNumber && String(order.invoiceNumber).trim().length > 0) {
    return {
      invoiceNumber: String(order.invoiceNumber).trim(),
      invoiceDate: order.invoiceDate ? new Date(order.invoiceDate) : new Date(order.createdAt || Date.now()),
    };
  }

  // 2. Query MongoDB for existing orders with numeric invoiceNumbers
  const ordersWithInvoice = await Order.find({
    invoiceNumber: { $exists: true, $ne: '' },
  })
    .select('invoiceNumber')
    .lean();

  let maxNum = 56; // Base offset: next will be 57
  for (const o of ordersWithInvoice) {
    if (o.invoiceNumber) {
      const match = String(o.invoiceNumber).match(/\d+/);
      if (match) {
        const val = parseInt(match[0], 10);
        if (!isNaN(val) && val > maxNum) {
          maxNum = val;
        }
      }
    }
  }

  const nextNumber = maxNum + 1;
  const assignedInvoiceNumber = String(nextNumber);
  const assignedInvoiceDate = order.createdAt ? new Date(order.createdAt) : new Date();

  // 3. Atomically update the order record
  await Order.findByIdAndUpdate(order._id, {
    $set: {
      invoiceNumber: assignedInvoiceNumber,
      invoiceDate: assignedInvoiceDate,
    },
  });

  order.invoiceNumber = assignedInvoiceNumber;
  order.invoiceDate = assignedInvoiceDate;

  return {
    invoiceNumber: assignedInvoiceNumber,
    invoiceDate: assignedInvoiceDate,
  };
}
