export type ProductCategory = 'electronics' | 'mens' | 'womens' | 'cosmetics' | 'combo';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'upay' | 'card' | 'cod';

export type DeliveryZone = 'dhaka' | 'outside_dhaka';

export type AppView = 'store' | 'track' | 'admin' | 'delivery';

export interface Product {
  id: string;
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
  active: boolean;
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  variant: string;
  price: number;
  quantity: number;
  image: string;
}

export interface OrderEvent {
  status: OrderStatus;
  label: string;
  note: string;
  timestamp: string;
  actor: string;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  zone: DeliveryZone;
  note?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending_verification' | 'cod_due';
  trxId?: string;
  senderNumber?: string;
  status: OrderStatus;
  assignedRiderId?: string;
  assignedRiderName?: string;
  events: OrderEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord {
  phone: string;
  name: string;
  address: string;
  zone: DeliveryZone;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
}

export interface DeliveryRider {
  id: string;
  name: string;
  phone: string;
  area: string;
  active: boolean;
}

export interface SmsLog {
  id: string;
  orderId: string;
  phone: string;
  message: string;
  status: 'sent' | 'queued_local';
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'order' | 'delivery' | 'alert' | 'chat' | 'promo';
  orderId?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'admin' | 'ai';
  text: string;
  createdAt: string;
}

export interface LiveChatSession {
  sessionId: string;
  customerName: string;
  customerPhone?: string;
  messages: ChatMessage[];
  unreadByAdmin: number;
  updatedAt: string;
}

export interface AdminOverview {
  totalRevenue: number;
  todayRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  lowStockCount: number;
  customerCount: number;
  unreadChats: number;
  dailySales: Array<{ date: string; label: string; revenue: number; orders: number }>;
  paymentBreakdown: Array<{ method: PaymentMethod; label: string; count: number; amount: number }>;
  categorySales: Array<{ category: ProductCategory; label: string; amount: number }>;
}

export interface AuthSession {
  token: string;
  role: 'admin' | 'delivery';
  name: string;
  riderId?: string;
}

export interface BootstrapStatus {
  adminConfigured: boolean;
  deliveryConfigured: boolean;
  adminEnvLocked: boolean;
  deliveryEnvLocked: boolean;
  geminiConfigured: boolean;
  smsConfigured: boolean;
}
