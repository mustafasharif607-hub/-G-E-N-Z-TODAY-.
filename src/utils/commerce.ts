import type {
  CartItem,
  DeliveryZone,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
} from '../types';

export const CATEGORY_LABELS: Record<ProductCategory | 'all', string> = {
  all: 'সব পণ্য',
  electronics: 'ইলেকট্রনিক্স',
  mens: 'ছেলেদের ফ্যাশন',
  womens: 'মেয়েদের ফ্যাশন',
  cosmetics: 'কসমেটিক্স',
  combo: 'স্পেশাল কম্বো',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'অর্ডার গ্রহণ হয়েছে',
  confirmed: 'কনফার্মড',
  packed: 'প্যাকিং সম্পন্ন',
  shipped: 'কুরিয়ারে পাঠানো হয়েছে',
  out_for_delivery: 'ডেলিভারি ম্যান পথে আছেন',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'বাতিল করা হয়েছে',
};

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  {
    name: string;
    shortName: string;
    subtitle: string;
    accentColor: string;
    gradientClass: string;
    softBgClass: string;
    borderClass: string;
    badgeText: string;
    requiresTrx: boolean;
    merchantNumber?: string;
    instruction: string;
  }
> = {
  bkash: {
    name: 'বিকাশ (bKash)',
    shortName: 'bKash',
    subtitle: 'তাৎক্ষণিক মোবাইল পেমেন্ট',
    accentColor: '#E2136E',
    gradientClass: 'from-[#E2136E] to-[#B80B56]',
    softBgClass: 'bg-[#FFF0F6]',
    borderClass: 'border-[#F7B6D2]',
    badgeText: 'দ্রুত ভেরিফিকেশন',
    requiresTrx: true,
    merchantNumber: '01700-000111',
    instruction: 'বিকাশ অ্যাপ থেকে Send Money বা Payment করে নিচে আপনার প্রেরক নম্বর ও Transaction ID লিখুন।',
  },
  nagad: {
    name: 'নগদ (Nagad)',
    shortName: 'Nagad',
    subtitle: 'ক্যাশলেস নিরাপদ লেনদেন',
    accentColor: '#ED1C24',
    gradientClass: 'from-[#F6921E] to-[#ED1C24]',
    softBgClass: 'bg-[#FFF5EE]',
    borderClass: 'border-[#FCD0AE]',
    badgeText: 'শূন্য ঝামেলা',
    requiresTrx: true,
    merchantNumber: '01800-000222',
    instruction: 'নগদ অ্যাপ থেকে পেমেন্ট সম্পন্ন করে Transaction ID (TxID) ও নম্বর নিচে দিন।',
  },
  rocket: {
    name: 'রকেট (Rocket)',
    shortName: 'Rocket',
    subtitle: 'ডাচ-বাংলা মোবাইল ব্যাংকিং',
    accentColor: '#8C3494',
    gradientClass: 'from-[#8C3494] to-[#631F6B]',
    softBgClass: 'bg-[#FAF2FC]',
    borderClass: 'border-[#E0B9E6]',
    badgeText: 'ব্যাংকিং নিরাপত্তা',
    requiresTrx: true,
    merchantNumber: '01900-000333-4',
    instruction: 'রকেট অ্যাপ থেকে Send Money করে TxID ও মোবাইল নম্বর এখানে লিখুন।',
  },
  upay: {
    name: 'উপায় (Upay)',
    shortName: 'Upay',
    subtitle: 'ইউসিবি স্মার্ট ওয়ালেট',
    accentColor: '#0052A5',
    gradientClass: 'from-[#0066CC] to-[#004080]',
    softBgClass: 'bg-[#EFF6FF]',
    borderClass: 'border-[#BFDBFE]',
    badgeText: 'স্মার্ট ওয়ালেট',
    requiresTrx: true,
    merchantNumber: '01600-000444',
    instruction: 'উপায় অ্যাপে পেমেন্ট করে নিচে Transaction ID ও প্রেরক নম্বর যুক্ত করুন।',
  },
  card: {
    name: 'ভিসা / মাস্টারকার্ড',
    shortName: 'Card',
    subtitle: 'ডেবিট ও ক্রেডিট কার্ড পেমেন্ট',
    accentColor: '#1E293B',
    gradientClass: 'from-[#334155] to-[#0F172A]',
    softBgClass: 'bg-[#F1F5F9]',
    borderClass: 'border-[#CBD5E1]',
    badgeText: 'সুরক্ষিত গেটওয়ে',
    requiresTrx: true,
    instruction: 'আপনার কার্ড অনুমোদন রেফারেন্স নম্বর লিখুন (SSLCommerz লাইভ গেটওয়ে হুক প্রস্তুত)।',
  },
  cod: {
    name: 'ক্যাশ অন ডেলিভারি',
    shortName: 'COD',
    subtitle: 'পণ্য হাতে পেয়ে টাকা দিন',
    accentColor: '#15803D',
    gradientClass: 'from-[#16A34A] to-[#166534]',
    softBgClass: 'bg-[#F0FDF4]',
    borderClass: 'border-[#BBF7D0]',
    badgeText: 'সবচেয়ে জনপ্রিয়',
    requiresTrx: false,
    instruction: 'ডেলিভারি ম্যানের কাছ থেকে পণ্য দেখে নিয়ে সরাসরি নগদ টাকা পরিশোধ করুন।',
  },
};

export const DELIVERY_FEES: Record<DeliveryZone, number> = {
  dhaka: 70,
  outside_dhaka: 130,
};

export const FREE_DELIVERY_THRESHOLD = 3500;

export const ALLOWED_COUPONS: Record<string, { type: 'percent' | 'flat'; value: number; minSubtotal: number }> = {
  GENZ10: { type: 'percent', value: 10, minSubtotal: 1000 },
  WELCOME200: { type: 'flat', value: 200, minSubtotal: 1500 },
};

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-US')}`;
}

export function isValidBDPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s-]/g, '').replace(/^\+88/, '');
  return /^01[3-9]\d{8}$/.test(cleaned);
}

export function normalizeBDPhone(raw: string): string {
  return raw.replace(/[\s-]/g, '').replace(/^\+88/, '');
}

export function isValidTrxId(raw: string): boolean {
  const trimmed = raw.trim();
  return /^[A-Za-z0-9_-]{5,32}$/.test(trimmed);
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function calculateCartTotals(
  cart: CartItem[],
  products: Product[],
  zone: DeliveryZone,
  couponCode?: string
): {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponApplied: string | null;
  itemCount: number;
  freeDeliveryRemaining: number;
} {
  let subtotal = 0;
  let itemCount = 0;

  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId && p.active);
    if (!product || item.quantity <= 0) continue;
    const qty = Math.min(item.quantity, product.stock);
    if (qty <= 0) continue;
    subtotal += product.price * qty;
    itemCount += qty;
  }

  let discount = 0;
  let couponApplied: string | null = null;
  if (couponCode) {
    const code = couponCode.trim().toUpperCase();
    const rule = ALLOWED_COUPONS[code];
    if (rule && subtotal >= rule.minSubtotal) {
      discount =
        rule.type === 'percent' ? Math.round((subtotal * rule.value) / 100) : rule.value;
      couponApplied = code;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const deliveryFee =
    subtotal === 0
      ? 0
      : afterDiscount >= FREE_DELIVERY_THRESHOLD
        ? 0
        : DELIVERY_FEES[zone];

  const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - afterDiscount);

  return {
    subtotal,
    deliveryFee,
    discount,
    total: afterDiscount + deliveryFee,
    couponApplied,
    itemCount,
    freeDeliveryRemaining,
  };
}

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'packed', 'cancelled'],
  confirmed: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'out_for_delivery', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

export function buildOrderSmsMessage(order: {
  id: string;
  customerName: string;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
}): string {
  const methodLabel = PAYMENT_METHOD_META[order.paymentMethod].shortName;
  if (order.status === 'pending') {
    return `★G E N"Z TODAY★: প্রিয় ${order.customerName}, আপনার অর্ডার ${order.id} (মোট ${formatBDT(order.total)}, ${methodLabel}) সফলভাবে গ্রহণ করা হয়েছে। ট্র্যাকিং করুন ওয়েবসাইটে। ধন্যবাদ!`;
  }
  return `★G E N"Z TODAY★: প্রিয় ${order.customerName}, আপনার অর্ডার ${order.id} এর বর্তমান অবস্থা: "${ORDER_STATUS_LABELS[order.status]}"। সহায়তার জন্য লাইভ চ্যাটে যোগাযোগ করুন।`;
}

export function escapeCsvCell(value: string | number | undefined | null): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOrdersCsv(orders: Order[]): string {
  const header = [
    'Order ID',
    'Date',
    'Customer Name',
    'Phone',
    'Zone',
    'Address',
    'Items',
    'Payment Method',
    'Trx ID',
    'Subtotal',
    'Delivery Fee',
    'Discount',
    'Total BDT',
    'Status',
    'Assigned Rider',
  ].join(',');

  const rows = orders.map((order) => {
    const itemsSummary = order.items
      .map((i) => `${i.name} (${i.variant}) x${i.quantity}`)
      .join('; ');
    return [
      order.id,
      order.createdAt,
      order.customerName,
      order.phone,
      order.zone === 'dhaka' ? 'Dhaka' : 'Outside Dhaka',
      order.address,
      itemsSummary,
      order.paymentMethod.toUpperCase(),
      order.trxId ?? '',
      order.subtotal,
      order.deliveryFee,
      order.discount,
      order.total,
      order.status,
      order.assignedRiderName ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [header, ...rows].join('\r\n');
}

export function aggregateDailySales(
  orders: Order[],
  days = 7,
  nowDate = new Date()
): Array<{ date: string; label: string; revenue: number; orders: number }> {
  const result: Array<{ date: string; label: string; revenue: number; orders: number }> = [];
  const bnMonths = ['জানু', 'ফেব', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে'];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(nowDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const isoDay = d.toISOString().slice(0, 10);
    const label = `${d.getDate()} ${bnMonths[d.getMonth()]}`;

    const dayOrders = orders.filter(
      (o) => o.status !== 'cancelled' && o.createdAt.slice(0, 10) === isoDay
    );

    result.push({
      date: isoDay,
      label,
      revenue: dayOrders.reduce((sum, o) => sum + o.total, 0),
      orders: dayOrders.length,
    });
  }

  return result;
}
