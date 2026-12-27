import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminOverview,
  AppNotification,
  CustomerRecord,
  DeliveryRider,
  DeliveryZone,
  LiveChatSession,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  SmsLog,
} from '../src/types.ts';
import {
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_META,
  aggregateDailySales,
  buildOrderSmsMessage,
  calculateCartTotals,
  canTransitionOrderStatus,
  isSafeImageUrl,
  isValidBDPhone,
  isValidTrxId,
  normalizeBDPhone,
} from '../src/utils/commerce.ts';

export interface StoredCredentials {
  adminHash?: string;
  adminSalt?: string;
  deliveryHash?: string;
  deliverySalt?: string;
}

export interface DatabaseState {
  products: Product[];
  orders: Order[];
  riders: DeliveryRider[];
  smsLogs: SmsLog[];
  notifications: AppNotification[];
  chats: LiveChatSession[];
  credentials: StoredCredentials;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

export function hashSecret(plain: string, salt = crypto.randomBytes(16).toString('hex')): { hash: string; salt: string } {
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifySecretHash(plain: string, hash: string, salt: string): boolean {
  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const stored = Buffer.from(hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function daysAgoIso(days: number, hour = 11): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod-headphones-01',
    name: 'ক্রিমসন প্রো অয়্যারলেস হেডফোন',
    category: 'electronics',
    price: 3850,
    compareAtPrice: 4600,
    stock: 18,
    sku: 'GZ-EL-201',
    description:
      'হাইব্রিড নয়েজ ক্যান্সেলেশন, ৪০ ঘণ্টা ব্যাটারি ব্যাকআপ এবং রোজ-গোল্ড মেটালিক ফিনিশ। গেমিং, মিউজিক ও মিটিংয়ের জন্য প্রিমিয়াম সাউন্ড।',
    image: '/src/assets/images/product_headphones_pro_1798338770299.jpg',
    variants: ['Crimson Rose', 'Matte Wine'],
    tag: 'বেস্টসেলার',
    specs: ['Bluetooth 5.4', '40h ব্যাটারি', 'USB-C ফাস্ট চার্জ', '১ বছর ওয়ারেন্টি'],
    active: true,
  },
  {
    id: 'prod-watch-buds-02',
    name: 'রোজ গোল্ড স্মার্টওয়াচ ও ইয়ারবাডস সেট',
    category: 'electronics',
    price: 4290,
    compareAtPrice: 5200,
    stock: 12,
    sku: 'GZ-EL-202',
    description:
      'AMOLED ডিসপ্লে যুক্ত স্মার্টওয়াচ (ব্লুটুথ কলিং ও হার্ট-রেট মনিটর) এবং পার্ল-হোয়াইট ট্রু অয়্যারলেস ইয়ারবাডস—একই প্যাকেজে।',
    image: '/src/assets/images/product_smartwatch_earbuds_1798338770316.jpg',
    variants: ['Rose Gold Set', 'Pearl Edition'],
    tag: 'নতুন ২০২৭',
    specs: ['1.9" AMOLED', 'IP68 ওয়াটারপ্রুফ', 'ENC কলিং মাইক', '৭ দিন স্ট্যান্ডবাই'],
    active: true,
  },
  {
    id: 'prod-mens-jacket-03',
    name: 'বার্গান্ডি ওভারসাইজড স্ট্রিটওয়্যার জ্যাকেট',
    category: 'mens',
    price: 2450,
    compareAtPrice: 2990,
    stock: 22,
    sku: 'GZ-MN-301',
    description:
      'হেভিওয়েট কটন-টুইল ফ্যাব্রিকে তৈরি আধুনিক Gen-Z ওভারসাইজড ফিট জ্যাকেট। শীত ও হালকা ঠান্ডায় আরামদায়ক এবং স্টাইলিশ লুক।',
    image: '/src/assets/images/product_mens_streetwear_1798338771416.jpg',
    variants: ['M', 'L', 'XL'],
    tag: 'ছেলেদের ট্রেন্ড',
    specs: ['380 GSM কটন', 'রিল্যাক্সড ফিট', 'মেটাল জিপার', 'ডাবল পকেট'],
    active: true,
  },
  {
    id: 'prod-womens-coord-04',
    name: 'ব্লাশ রোজ এমব্রয়ডারি কো-অর্ড সেট',
    category: 'womens',
    price: 2890,
    compareAtPrice: 3500,
    stock: 15,
    sku: 'GZ-WM-401',
    description:
      'সিল্ক-কটন ব্লেন্ডের ওপর নিখুঁত ফ্লোরাল এমব্রয়ডারি করা মেয়েদের টু-পিস কো-অর্ড ড্রেস। যেকোনো পার্টি বা ফেস্টিভ অনুষ্ঠানে দারুণ মানাবে।',
    image: '/src/assets/images/product_womens_fashion_1798338770096.jpg',
    variants: ['S', 'M', 'L'],
    tag: 'এক্সক্লুসিভ',
    specs: ['প্রিমিয়াম সিল্ক-কটন', 'হ্যান্ড-স্টাইল এমব্রয়ডারি', 'ব্রিদেবল লাইনিং'],
    active: true,
  },
  {
    id: 'prod-cosmetics-05',
    name: 'গ্লো সিরাম, ম্যাট লিপস্টিক ও পারফিউম সেট',
    category: 'cosmetics',
    price: 2150,
    compareAtPrice: 2700,
    stock: 4,
    sku: 'GZ-CM-501',
    description:
      'নিয়াসিনামাইড ও রোজ-এক্সট্র্যাক্ট গ্লো সিরাম, ১২ ঘণ্টা লং-লাস্টিং ক্রিমসন ম্যাট লিপস্টিক এবং সিগনেচার ফ্লোরাল ইডিপি পারফিউম।',
    image: '/src/assets/images/product_cosmetics_set_1798338769392.jpg',
    variants: ['Full 3pc Set', 'Skincare Duo'],
    tag: 'সীমিত স্টক',
    specs: ['ডার্মাটোলজিক্যালি টেস্টেড', 'প্যারাবেন ফ্রি', 'লং-লাস্টিং ফিনিশ'],
    active: true,
  },
  {
    id: 'prod-combo-06',
    name: 'Gen-Z ফেস্টিভ লাইফস্টাইল কম্বো বক্স',
    category: 'combo',
    price: 5490,
    compareAtPrice: 6800,
    stock: 9,
    sku: 'GZ-CB-601',
    description:
      'ক্রিমসন হেডফোন, সিগনেচার পারফিউম ও ট্রেন্ডি ওভারসাইজড স্ট্রিটওয়্যার—প্রিয়জনকে উপহার দেওয়ার জন্য সম্পূর্ণ প্রিমিয়াম গিফট বক্স।',
    image: '/src/assets/images/hero_genz_banner_1798338771069.jpg',
    variants: ['Men’s Edit', 'Women’s Edit'],
    tag: 'ফ্রি ডেলিভারি',
    specs: ['প্রিমিয়াম গিফট বক্স', 'ফ্রি এক্সপ্রেস ডেলিভারি', 'এক্সচেঞ্জ সুবিধা'],
    active: true,
  },
];

function createSeedState(): DatabaseState {
  const riders: DeliveryRider[] = [
    { id: 'rider-1', name: 'রাফি আহমেদ', phone: '01711223344', area: 'ঢাকা মেট্রো (মিরপুর ও উত্তরা)', active: true },
    { id: 'rider-2', name: 'তানভীর হাসান', phone: '01822334455', area: 'ঢাকা মেট্রো (ধানমন্ডি ও বনানী)', active: true },
    { id: 'rider-3', name: 'মাহমুদ ইসলাম', phone: '01933445566', area: 'সারাদেশ কুরিয়ার হাব', active: true },
  ];

  const orders: Order[] = [
    {
      id: 'GZ-2027-1041',
      customerName: 'সাদিয়া আফরিন',
      phone: '01715000112',
      address: 'বাসা ২৪, রোড ৭, ধানমন্ডি, ঢাকা-১২০৫',
      zone: 'dhaka',
      items: [
        {
          productId: 'prod-womens-coord-04',
          name: 'ব্লাশ রোজ এমব্রয়ডারি কো-অর্ড সেট',
          variant: 'M',
          price: 2890,
          quantity: 1,
          image: '/src/assets/images/product_womens_fashion_1798338770096.jpg',
        },
      ],
      subtotal: 2890,
      deliveryFee: 70,
      discount: 0,
      total: 2960,
      paymentMethod: 'bkash',
      paymentStatus: 'paid',
      trxId: 'BK9X27L441',
      senderNumber: '01715000112',
      status: 'delivered',
      assignedRiderId: 'rider-2',
      assignedRiderName: 'তানভীর হাসান',
      events: [
        { status: 'pending', label: 'অর্ডার গ্রহণ হয়েছে', note: 'ওয়েবসাইট থেকে নতুন অর্ডার', timestamp: daysAgoIso(5, 10), actor: 'সিস্টেম' },
        { status: 'confirmed', label: 'কনফার্মড', note: 'বিকাশ পেমেন্ট যাচাই সম্পন্ন', timestamp: daysAgoIso(5, 11), actor: 'অ্যাডমিন' },
        { status: 'packed', label: 'প্যাকিং সম্পন্ন', note: 'গিফট র‍্যাপিংসহ প্রস্তুত', timestamp: daysAgoIso(4, 10), actor: 'অ্যাডমিন' },
        { status: 'out_for_delivery', label: 'ডেলিভারি ম্যান পথে আছেন', note: 'রাইডার তানভীর হাসান পিকআপ করেছেন', timestamp: daysAgoIso(4, 14), actor: 'তানভীর হাসান' },
        { status: 'delivered', label: 'ডেলিভারি সম্পন্ন', note: 'কাস্টমার পণ্য বুঝে পেয়েছেন', timestamp: daysAgoIso(4, 17), actor: 'তানভীর হাসান' },
      ],
      createdAt: daysAgoIso(5, 10),
      updatedAt: daysAgoIso(4, 17),
    },
    {
      id: 'GZ-2027-1042',
      customerName: 'নাফিস করিম',
      phone: '01819000224',
      address: 'ফ্ল্যাট ৪বি, সেক্টর ১১, উত্তরা, ঢাকা',
      zone: 'dhaka',
      items: [
        {
          productId: 'prod-headphones-01',
          name: 'ক্রিমসন প্রো অয়্যারলেস হেডফোন',
          variant: 'Crimson Rose',
          price: 3850,
          quantity: 1,
          image: '/src/assets/images/product_headphones_pro_1798338770299.jpg',
        },
      ],
      subtotal: 3850,
      deliveryFee: 0,
      discount: 0,
      total: 3850,
      paymentMethod: 'nagad',
      paymentStatus: 'paid',
      trxId: 'NG44K9201M',
      senderNumber: '01819000224',
      status: 'out_for_delivery',
      assignedRiderId: 'rider-1',
      assignedRiderName: 'রাফি আহমেদ',
      events: [
        { status: 'pending', label: 'অর্ডার গ্রহণ হয়েছে', note: 'নগদ পেমেন্টসহ অর্ডার', timestamp: daysAgoIso(2, 12), actor: 'সিস্টেম' },
        { status: 'confirmed', label: 'কনফার্মড', note: 'অ্যাডমিন অনুমোদন করেছেন', timestamp: daysAgoIso(2, 13), actor: 'অ্যাডমিন' },
        { status: 'packed', label: 'প্যাকিং সম্পন্ন', note: 'সুরক্ষিত বাবল র‍্যাপিং', timestamp: daysAgoIso(1, 10), actor: 'অ্যাডমিন' },
        { status: 'out_for_delivery', label: 'ডেলিভারি ম্যান পথে আছেন', note: 'রাইডার রাফি আহমেদ উত্তরায় যাচ্ছেন', timestamp: daysAgoIso(0, 9), actor: 'রাফি আহমেদ' },
      ],
      createdAt: daysAgoIso(2, 12),
      updatedAt: daysAgoIso(0, 9),
    },
    {
      id: 'GZ-2027-1043',
      customerName: 'ফারহানা ইয়াসমিন',
      phone: '01914000338',
      address: 'আগ্রাবাদ সি/এ, চট্টগ্রাম',
      zone: 'outside_dhaka',
      items: [
        {
          productId: 'prod-cosmetics-05',
          name: 'গ্লো সিরাম, ম্যাট লিপস্টিক ও পারফিউম সেট',
          variant: 'Full 3pc Set',
          price: 2150,
          quantity: 1,
          image: '/src/assets/images/product_cosmetics_set_1798338769392.jpg',
        },
        {
          productId: 'prod-mens-jacket-03',
          name: 'বার্গান্ডি ওভারসাইজড স্ট্রিটওয়্যার জ্যাকেট',
          variant: 'L',
          price: 2450,
          quantity: 1,
          image: '/src/assets/images/product_mens_streetwear_1798338771416.jpg',
        },
      ],
      subtotal: 4600,
      deliveryFee: 0,
      discount: 0,
      total: 4600,
      paymentMethod: 'cod',
      paymentStatus: 'cod_due',
      status: 'confirmed',
      assignedRiderId: 'rider-3',
      assignedRiderName: 'মাহমুদ ইসলাম',
      events: [
        { status: 'pending', label: 'অর্ডার গ্রহণ হয়েছে', note: 'ক্যাশ অন ডেলিভারি অর্ডার', timestamp: daysAgoIso(1, 14), actor: 'সিস্টেম' },
        { status: 'confirmed', label: 'কনফার্মড', note: 'ফোনে নিশ্চিত করা হয়েছে', timestamp: daysAgoIso(0, 10), actor: 'অ্যাডমিন' },
      ],
      createdAt: daysAgoIso(1, 14),
      updatedAt: daysAgoIso(0, 10),
    },
    {
      id: 'GZ-2027-1044',
      customerName: 'আরমান চৌধুরী',
      phone: '01618000559',
      address: 'মিরপুর ১০, ব্লক সি, ঢাকা-১২১৬',
      zone: 'dhaka',
      items: [
        {
          productId: 'prod-watch-buds-02',
          name: 'রোজ গোল্ড স্মার্টওয়াচ ও ইয়ারবাডস সেট',
          variant: 'Rose Gold Set',
          price: 4290,
          quantity: 1,
          image: '/src/assets/images/product_smartwatch_earbuds_1798338770316.jpg',
        },
      ],
      subtotal: 4290,
      deliveryFee: 0,
      discount: 0,
      total: 4290,
      paymentMethod: 'rocket',
      paymentStatus: 'pending_verification',
      trxId: 'RK882027PL',
      senderNumber: '01618000559',
      status: 'pending',
      events: [
        { status: 'pending', label: 'অর্ডার গ্রহণ হয়েছে', note: 'রকেট ট্রানজেকশন যাচাইয়ের অপেক্ষায়', timestamp: daysAgoIso(0, 11), actor: 'সিস্টেম' },
      ],
      createdAt: daysAgoIso(0, 11),
      updatedAt: daysAgoIso(0, 11),
    },
  ];

  const smsLogs: SmsLog[] = orders.map((order, idx) => ({
    id: `sms-seed-${idx + 1}`,
    orderId: order.id,
    phone: order.phone,
    message: buildOrderSmsMessage({
      id: order.id,
      customerName: order.customerName,
      total: order.total,
      status: order.status,
      paymentMethod: order.paymentMethod,
    }),
    status: 'queued_local',
    createdAt: order.updatedAt,
  }));

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      title: 'অর্ডার GZ-2027-1042 পথে আছে',
      message: 'ডেলিভারি ম্যান রাফি আহমেদ আপনার পার্সেল নিয়ে রওনা হয়েছেন।',
      type: 'delivery',
      orderId: 'GZ-2027-1042',
      createdAt: daysAgoIso(0, 9),
    },
    {
      id: 'notif-2',
      title: 'সীমিত স্টক সতর্কতা',
      message: 'গ্লো সিরাম, ম্যাট লিপস্টিক ও পারফিউম সেটে মাত্র ৪টি ইউনিট বাকি আছে।',
      type: 'alert',
      createdAt: daysAgoIso(0, 8),
    },
    {
      id: 'notif-3',
      title: 'নতুন ২০২৭ অফার',
      message: '৳৩,৫০০+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি ও GENZ10 কুপনে ১০% ছাড়।',
      type: 'promo',
      createdAt: daysAgoIso(1, 10),
    },
  ];

  const chats: LiveChatSession[] = [
    {
      sessionId: 'chat-demo-sadia',
      customerName: 'সাদিয়া আফরিন',
      customerPhone: '01715000112',
      messages: [
        {
          id: 'm1',
          sender: 'customer',
          text: 'আসসালামু আলাইকুম, ব্লাশ রোজ কো-অর্ড সেটটি কি M সাইজে পাওয়া যাবে?',
          createdAt: daysAgoIso(0, 9),
        },
        {
          id: 'm2',
          sender: 'admin',
          text: 'ওয়ালাইকুম সালাম! জি, M সাইজ স্টকে আছে। ঢাকায় ২৪-৪৮ ঘণ্টায় ডেলিভারি দেওয়া হয়।',
          createdAt: daysAgoIso(0, 10),
        },
      ],
      unreadByAdmin: 0,
      updatedAt: daysAgoIso(0, 10),
    },
  ];

  return {
    products: DEFAULT_PRODUCTS,
    orders,
    riders,
    smsLogs,
    notifications,
    chats,
    credentials: {},
  };
}

class StoreManager {
  private state: DatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
          return {
            products: parsed.products,
            orders: parsed.orders,
            riders: Array.isArray(parsed.riders) ? parsed.riders : [],
            smsLogs: Array.isArray(parsed.smsLogs) ? parsed.smsLogs : [],
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
            chats: Array.isArray(parsed.chats) ? parsed.chats : [],
            credentials: parsed.credentials ?? {},
          };
        }
      }
    } catch {
      // Fall back to fresh seed state if file is unreadable
    }
    const seed = createSeedState();
    this.persistState(seed);
    return seed;
  }

  private persistState(next: DatabaseState): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tempPath, STORE_PATH);
  }

  private save(): void {
    this.persistState(this.state);
  }

  getBootstrapStatus() {
    const adminEnvLocked = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const deliveryEnvLocked = Boolean(process.env.DELIVERY_PASSCODE?.trim());
    return {
      adminConfigured: adminEnvLocked || Boolean(this.state.credentials.adminHash && this.state.credentials.adminSalt),
      deliveryConfigured:
        deliveryEnvLocked || Boolean(this.state.credentials.deliveryHash && this.state.credentials.deliverySalt),
      adminEnvLocked,
      deliveryEnvLocked,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      smsConfigured: Boolean(process.env.SMS_GATEWAY_URL?.trim() && process.env.SMS_GATEWAY_API_KEY?.trim()),
    };
  }

  setupPasscodes(adminPasscode: string, deliveryPasscode?: string): void {
    const status = this.getBootstrapStatus();
    if (status.adminEnvLocked || status.adminConfigured) {
      throw new Error('অ্যাডমিন পাসকোড ইতিমধ্যেই সেট করা আছে।');
    }
    if (adminPasscode.length < 6 || adminPasscode.length > 64) {
      throw new Error('অ্যাডমিন পাসকোড কমপক্ষে ৬ অক্ষরের হতে হবে।');
    }
    const adminCred = hashSecret(adminPasscode);
    this.state.credentials.adminHash = adminCred.hash;
    this.state.credentials.adminSalt = adminCred.salt;

    if (deliveryPasscode && deliveryPasscode.trim().length > 0 && !status.deliveryEnvLocked) {
      if (deliveryPasscode.trim().length < 6 || deliveryPasscode.trim().length > 64) {
        throw new Error('ডেলিভারি পাসকোড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      }
      const deliveryCred = hashSecret(deliveryPasscode.trim());
      this.state.credentials.deliveryHash = deliveryCred.hash;
      this.state.credentials.deliverySalt = deliveryCred.salt;
    } else if (!status.deliveryConfigured && !status.deliveryEnvLocked) {
      const deliveryCred = hashSecret(adminPasscode);
      this.state.credentials.deliveryHash = deliveryCred.hash;
      this.state.credentials.deliverySalt = deliveryCred.salt;
    }

    this.save();
  }

  verifyPasscode(role: 'admin' | 'delivery', passcode: string): boolean {
    if (role === 'admin') {
      const envPass = process.env.ADMIN_PASSCODE?.trim();
      if (envPass) return safeEqualString(passcode, envPass);
      if (this.state.credentials.adminHash && this.state.credentials.adminSalt) {
        return verifySecretHash(passcode, this.state.credentials.adminHash, this.state.credentials.adminSalt);
      }
      return false;
    }

    const envPass = process.env.DELIVERY_PASSCODE?.trim();
    if (envPass) return safeEqualString(passcode, envPass);
    if (this.state.credentials.deliveryHash && this.state.credentials.deliverySalt) {
      return verifySecretHash(passcode, this.state.credentials.deliveryHash, this.state.credentials.deliverySalt);
    }
    return false;
  }

  listProducts(includeInactive = false): Product[] {
    return this.state.products.filter((p) => includeInactive || p.active);
  }

  createProduct(input: {
    name: string;
    category: ProductCategory;
    price: number;
    compareAtPrice?: number;
    stock: number;
    sku: string;
    description: string;
    image: string;
    variants: string[];
    tag?: string;
    specs?: string[];
  }): Product {
    if (!isSafeImageUrl(input.image)) {
      throw new Error('শুধুমাত্র নিরাপদ HTTPS বা বিল্ট-ইন ছবির লিংক ব্যবহার করা যাবে।');
    }
    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim().slice(0, 120),
      category: input.category,
      price: Math.max(1, Math.round(input.price)),
      compareAtPrice: input.compareAtPrice ? Math.max(1, Math.round(input.compareAtPrice)) : undefined,
      stock: Math.max(0, Math.round(input.stock)),
      sku: input.sku.trim().slice(0, 40) || `GZ-${Date.now().toString().slice(-4)}`,
      description: input.description.trim().slice(0, 600),
      image: input.image.trim(),
      variants: input.variants.filter((v) => v.trim()).slice(0, 8),
      tag: input.tag?.trim().slice(0, 30) || undefined,
      specs: input.specs?.filter((s) => s.trim()).slice(0, 6),
      active: true,
    };
    this.state.products.unshift(product);
    this.save();
    return product;
  }

  updateProduct(id: string, patch: Partial<Product>): Product {
    const idx = this.state.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('পণ্যটি পাওয়া যায়নি।');
    const current = this.state.products[idx];
    if (patch.image !== undefined && !isSafeImageUrl(patch.image)) {
      throw new Error('অবৈধ ছবির লিংক।');
    }
    const updated: Product = {
      ...current,
      name: patch.name !== undefined ? String(patch.name).trim().slice(0, 120) : current.name,
      category: patch.category ?? current.category,
      price: patch.price !== undefined ? Math.max(1, Math.round(Number(patch.price))) : current.price,
      compareAtPrice:
        patch.compareAtPrice !== undefined
          ? patch.compareAtPrice
            ? Math.max(1, Math.round(Number(patch.compareAtPrice)))
            : undefined
          : current.compareAtPrice,
      stock: patch.stock !== undefined ? Math.max(0, Math.round(Number(patch.stock))) : current.stock,
      sku: patch.sku !== undefined ? String(patch.sku).trim().slice(0, 40) : current.sku,
      description:
        patch.description !== undefined ? String(patch.description).trim().slice(0, 600) : current.description,
      image: patch.image !== undefined ? String(patch.image).trim() : current.image,
      tag: patch.tag !== undefined ? String(patch.tag).trim().slice(0, 30) || undefined : current.tag,
      active: patch.active !== undefined ? Boolean(patch.active) : current.active,
    };
    this.state.products[idx] = updated;
    this.save();
    return updated;
  }

  deleteProduct(id: string): void {
    const idx = this.state.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('পণ্যটি পাওয়া যায়নি।');
    this.state.products.splice(idx, 1);
    this.save();
  }

  async dispatchOrderSms(order: Order): Promise<SmsLog> {
    const message = buildOrderSmsMessage({
      id: order.id,
      customerName: order.customerName,
      total: order.total,
      status: order.status,
      paymentMethod: order.paymentMethod,
    });

    let status: 'sent' | 'queued_local' = 'queued_local';
    const gatewayUrl = process.env.SMS_GATEWAY_URL?.trim();
    const gatewayKey = process.env.SMS_GATEWAY_API_KEY?.trim();
    const senderId = process.env.SMS_SENDER_ID?.trim() || 'GENZTODAY';

    if (gatewayUrl && gatewayKey) {
      try {
        const parsed = new URL(gatewayUrl);
        if (parsed.protocol === 'https:') {
          const resp = await fetch(parsed.toString(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${gatewayKey}`,
            },
            body: JSON.stringify({ to: order.phone, sender: senderId, message }),
          });
          if (resp.ok) {
            status = 'sent';
          }
        }
      } catch {
        status = 'queued_local';
      }
    }

    const log: SmsLog = {
      id: `sms-${crypto.randomUUID().slice(0, 8)}`,
      orderId: order.id,
      phone: order.phone,
      message,
      status,
      createdAt: new Date().toISOString(),
    };
    this.state.smsLogs.unshift(log);
    this.state.smsLogs = this.state.smsLogs.slice(0, 200);
    return log;
  }

  pushNotification(input: {
    title: string;
    message: string;
    type: AppNotification['type'];
    orderId?: string;
  }): AppNotification {
    const notif: AppNotification = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title.trim().slice(0, 120),
      message: input.message.trim().slice(0, 320),
      type: input.type,
      orderId: input.orderId,
      createdAt: new Date().toISOString(),
    };
    this.state.notifications.unshift(notif);
    this.state.notifications = this.state.notifications.slice(0, 100);
    return notif;
  }

  async createOrder(payload: {
    customerName: string;
    phone: string;
    address: string;
    zone: DeliveryZone;
    note?: string;
    items: Array<{ productId: string; variant: string; quantity: number }>;
    paymentMethod: PaymentMethod;
    trxId?: string;
    senderNumber?: string;
    couponCode?: string;
  }): Promise<{ order: Order; smsLog: SmsLog; notification: AppNotification }> {
    const customerName = payload.customerName.trim().slice(0, 100);
    const phone = normalizeBDPhone(payload.phone);
    const address = payload.address.trim().slice(0, 320);

    if (customerName.length < 2) throw new Error('আপনার পূর্ণ নাম লিখুন।');
    if (!isValidBDPhone(phone)) throw new Error('সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
    if (address.length < 8) throw new Error('সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।');
    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      throw new Error('আপনার কার্টে কোনো পণ্য নেই।');
    }

    const paymentMeta = PAYMENT_METHOD_META[payload.paymentMethod];
    if (!paymentMeta) throw new Error('অবৈধ পেমেন্ট মেথড।');

    let cleanTrxId: string | undefined;
    let cleanSender: string | undefined;
    if (paymentMeta.requiresTrx) {
      if (!payload.trxId || !isValidTrxId(payload.trxId)) {
        throw new Error(`${paymentMeta.name} এর সঠিক Transaction ID লিখুন।`);
      }
      cleanTrxId = payload.trxId.trim().toUpperCase();
      if (payload.senderNumber && payload.senderNumber.trim()) {
        if (!isValidBDPhone(payload.senderNumber)) {
          throw new Error('পেমেন্ট প্রেরক নম্বরটি সঠিক নয়।');
        }
        cleanSender = normalizeBDPhone(payload.senderNumber);
      }
    }

    // Recompute items and validate stock strictly on the server
    const verifiedItems: Order['items'] = [];
    for (const rawItem of payload.items) {
      const product = this.state.products.find((p) => p.id === rawItem.productId && p.active);
      if (!product) throw new Error('একটি পণ্য আর স্টকে নেই।');
      const qty = Math.floor(Number(rawItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
        throw new Error('পণ্যের পরিমাণ সঠিক নয়।');
      }
      if (product.stock < qty) {
        throw new Error(`"${product.name}" পর্যাপ্ত স্টকে নেই (মজুত: ${product.stock})।`);
      }
      verifiedItems.push({
        productId: product.id,
        name: product.name,
        variant: String(rawItem.variant || product.variants[0] || 'Standard').slice(0, 60),
        price: product.price,
        quantity: qty,
        image: product.image,
      });
    }

    const totals = calculateCartTotals(
      verifiedItems.map((i) => ({ productId: i.productId, variant: i.variant, quantity: i.quantity })),
      this.state.products,
      payload.zone,
      payload.couponCode
    );

    // Deduct stock atomically
    for (const item of verifiedItems) {
      const product = this.state.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.quantity);
        if (product.stock <= 5) {
          this.pushNotification({
            title: 'লো-স্টক অ্যালার্ট',
            message: `"${product.name}" এর স্টক কমে ${product.stock}টিতে দাঁড়িয়েছে।`,
            type: 'alert',
          });
        }
      }
    }

    const orderNum = 1045 + this.state.orders.length;
    const now = new Date().toISOString();
    const order: Order = {
      id: `GZ-2027-${orderNum}`,
      customerName,
      phone,
      address,
      zone: payload.zone,
      note: payload.note?.trim().slice(0, 240) || undefined,
      items: verifiedItems,
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      discount: totals.discount,
      total: totals.total,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentMethod === 'cod' ? 'cod_due' : 'pending_verification',
      trxId: cleanTrxId,
      senderNumber: cleanSender,
      status: 'pending',
      events: [
        {
          status: 'pending',
          label: ORDER_STATUS_LABELS.pending,
          note: `${paymentMeta.name} এর মাধ্যমে অর্ডার সম্পন্ন`,
          timestamp: now,
          actor: 'সিস্টেম',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    this.state.orders.unshift(order);
    const smsLog = await this.dispatchOrderSms(order);
    const notification = this.pushNotification({
      title: `নতুন অর্ডার ${order.id}`,
      message: `${order.customerName} (${paymentMeta.shortName}) — মোট ৳${order.total.toLocaleString('en-US')}`,
      type: 'order',
      orderId: order.id,
    });

    this.save();
    return { order, smsLog, notification };
  }

  trackOrder(orderId: string, phoneQuery: string): Order | null {
    const normalizedId = orderId.trim().toUpperCase();
    const cleanedPhone = phoneQuery.replace(/[\s-]/g, '').replace(/^\+88/, '');
    const order = this.state.orders.find((o) => o.id.toUpperCase() === normalizedId);
    if (!order) return null;
    if (cleanedPhone.length < 4) return null;
    if (order.phone === cleanedPhone || order.phone.endsWith(cleanedPhone)) {
      return order;
    }
    return null;
  }

  listOrders(): Order[] {
    return this.state.orders;
  }

  listOrdersForRider(riderId?: string): Order[] {
    if (!riderId) return this.state.orders.filter((o) => o.status !== 'cancelled');
    return this.state.orders.filter((o) => o.assignedRiderId === riderId);
  }

  async updateOrder(
    orderId: string,
    patch: {
      status?: OrderStatus;
      assignedRiderId?: string;
      paymentStatus?: Order['paymentStatus'];
      note?: string;
    },
    actor: string,
    restrictToRiderId?: string
  ): Promise<{ order: Order; smsLog?: SmsLog }> {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('অর্ডারটি পাওয়া যায়নি।');

    if (restrictToRiderId && order.assignedRiderId !== restrictToRiderId) {
      throw new Error('এই অর্ডারটি আপনার জন্য নির্ধারিত নয়।');
    }

    if (patch.assignedRiderId !== undefined) {
      if (patch.assignedRiderId === '') {
        order.assignedRiderId = undefined;
        order.assignedRiderName = undefined;
      } else {
        const rider = this.state.riders.find((r) => r.id === patch.assignedRiderId);
        if (!rider) throw new Error('ডেলিভারি ম্যান পাওয়া যায়নি।');
        order.assignedRiderId = rider.id;
        order.assignedRiderName = rider.name;
      }
    }

    if (patch.paymentStatus !== undefined && !restrictToRiderId) {
      order.paymentStatus = patch.paymentStatus;
    }

    let smsLog: SmsLog | undefined;
    if (patch.status && patch.status !== order.status) {
      if (!canTransitionOrderStatus(order.status, patch.status)) {
        throw new Error(
          `"${ORDER_STATUS_LABELS[order.status]}" থেকে সরাসরি "${ORDER_STATUS_LABELS[patch.status]}" অবস্থায় নেওয়া যাবে না।`
        );
      }
      order.status = patch.status;
      if (patch.status === 'delivered' && order.paymentMethod === 'cod') {
        order.paymentStatus = 'paid';
      }
      const eventNote = patch.note?.trim().slice(0, 200) || `অ্যাডমিন/রাইডার আপডেট (${actor})`;
      order.events.push({
        status: patch.status,
        label: ORDER_STATUS_LABELS[patch.status],
        note: eventNote,
        timestamp: new Date().toISOString(),
        actor,
      });

      smsLog = await this.dispatchOrderSms(order);
      this.pushNotification({
        title: `অর্ডার ${order.id} আপডেট`,
        message: `বর্তমান অবস্থা: ${ORDER_STATUS_LABELS[patch.status]}`,
        type: 'delivery',
        orderId: order.id,
      });
    }

    order.updatedAt = new Date().toISOString();
    this.save();
    return { order, smsLog };
  }

  getCustomers(): CustomerRecord[] {
    const map = new Map<string, CustomerRecord>();
    for (const order of this.state.orders) {
      const existing = map.get(order.phone);
      const spend = order.status === 'cancelled' ? 0 : order.total;
      if (!existing) {
        map.set(order.phone, {
          phone: order.phone,
          name: order.customerName,
          address: order.address,
          zone: order.zone,
          totalOrders: 1,
          totalSpent: spend,
          lastOrderAt: order.createdAt,
        });
      } else {
        existing.totalOrders += 1;
        existing.totalSpent += spend;
        if (order.createdAt > existing.lastOrderAt) {
          existing.lastOrderAt = order.createdAt;
          existing.address = order.address;
          existing.name = order.customerName;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }

  listRiders(): DeliveryRider[] {
    return this.state.riders;
  }

  addRider(input: { name: string; phone: string; area: string }): DeliveryRider {
    const phone = normalizeBDPhone(input.phone);
    if (!isValidBDPhone(phone)) throw new Error('সঠিক মোবাইল নম্বর দিন।');
    const rider: DeliveryRider = {
      id: `rider-${crypto.randomUUID().slice(0, 6)}`,
      name: input.name.trim().slice(0, 80),
      phone,
      area: input.area.trim().slice(0, 120),
      active: true,
    };
    this.state.riders.push(rider);
    this.save();
    return rider;
  }

  listSmsLogs(): SmsLog[] {
    return this.state.smsLogs;
  }

  listNotifications(): AppNotification[] {
    return this.state.notifications;
  }

  getOverview(): AdminOverview {
    const nonCancelled = this.state.orders.filter((o) => o.status !== 'cancelled');
    const todayIso = new Date().toISOString().slice(0, 10);
    const todayOrders = nonCancelled.filter((o) => o.createdAt.slice(0, 10) === todayIso);

    const paymentMap = new Map<PaymentMethod, { count: number; amount: number }>();
    const categoryMap = new Map<ProductCategory, number>();

    for (const order of nonCancelled) {
      const pm = paymentMap.get(order.paymentMethod) ?? { count: 0, amount: 0 };
      pm.count += 1;
      pm.amount += order.total;
      paymentMap.set(order.paymentMethod, pm);

      for (const item of order.items) {
        const prod = this.state.products.find((p) => p.id === item.productId);
        const cat: ProductCategory = prod?.category ?? 'electronics';
        categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + item.price * item.quantity);
      }
    }

    return {
      totalRevenue: nonCancelled.reduce((s, o) => s + o.total, 0),
      todayRevenue: todayOrders.reduce((s, o) => s + o.total, 0),
      totalOrders: this.state.orders.length,
      pendingOrders: this.state.orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length,
      deliveredOrders: this.state.orders.filter((o) => o.status === 'delivered').length,
      lowStockCount: this.state.products.filter((p) => p.active && p.stock <= 5).length,
      customerCount: this.getCustomers().length,
      unreadChats: this.state.chats.reduce((s, c) => s + c.unreadByAdmin, 0),
      dailySales: aggregateDailySales(this.state.orders, 7),
      paymentBreakdown: (Object.keys(PAYMENT_METHOD_META) as PaymentMethod[]).map((method) => ({
        method,
        label: PAYMENT_METHOD_META[method].shortName,
        count: paymentMap.get(method)?.count ?? 0,
        amount: paymentMap.get(method)?.amount ?? 0,
      })),
      categorySales: (['electronics', 'mens', 'womens', 'cosmetics', 'combo'] as ProductCategory[]).map(
        (category) => ({
          category,
          label: CATEGORY_LABELS[category],
          amount: categoryMap.get(category) ?? 0,
        })
      ),
    };
  }

  getChatSession(sessionId: string): LiveChatSession | null {
    return this.state.chats.find((c) => c.sessionId === sessionId) ?? null;
  }

  listChats(): LiveChatSession[] {
    return [...this.state.chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  addCustomerChatMessage(input: {
    sessionId: string;
    customerName: string;
    customerPhone?: string;
    text: string;
  }): LiveChatSession {
    const cleanId = input.sessionId.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    if (cleanId.length < 6) throw new Error('অবৈধ চ্যাট সেশন।');
    const cleanText = input.text.trim().slice(0, 600);
    if (!cleanText) throw new Error('বার্তা লিখুন।');

    let session = this.state.chats.find((c) => c.sessionId === cleanId);
    const now = new Date().toISOString();
    if (!session) {
      session = {
        sessionId: cleanId,
        customerName: input.customerName.trim().slice(0, 80) || 'সম্মানিত গ্রাহক',
        customerPhone: input.customerPhone ? normalizeBDPhone(input.customerPhone).slice(0, 20) : undefined,
        messages: [],
        unreadByAdmin: 0,
        updatedAt: now,
      };
      this.state.chats.unshift(session);
    }

    session.messages.push({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      sender: 'customer',
      text: cleanText,
      createdAt: now,
    });
    session.messages = session.messages.slice(-80);
    session.unreadByAdmin += 1;
    session.updatedAt = now;

    this.pushNotification({
      title: `লাইভ চ্যাট বার্তা (${session.customerName})`,
      message: cleanText.slice(0, 120),
      type: 'chat',
    });

    this.save();
    return session;
  }

  replyAdminChat(sessionId: string, text: string): LiveChatSession {
    const session = this.state.chats.find((c) => c.sessionId === sessionId);
    if (!session) throw new Error('চ্যাট সেশন পাওয়া যায়নি।');
    const cleanText = text.trim().slice(0, 600);
    if (!cleanText) throw new Error('উত্তর লিখুন।');
    const now = new Date().toISOString();
    session.messages.push({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      sender: 'admin',
      text: cleanText,
      createdAt: now,
    });
    session.messages = session.messages.slice(-80);
    session.unreadByAdmin = 0;
    session.updatedAt = now;
    this.save();
    return session;
  }
}

export const store = new StoreManager();
