import type {
  AdminOverview,
  AppNotification,
  AuthSession,
  BootstrapStatus,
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
} from '../types';

async function parseJsonOrThrow<T>(resp: Response): Promise<T> {
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'সার্ভারে সমস্যা হয়েছে।');
  }
  return data as T;
}

function authHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export const api = {
  async getBootstrapStatus(): Promise<BootstrapStatus> {
    return parseJsonOrThrow<BootstrapStatus>(await fetch('/api/bootstrap/status'));
  },

  async getProducts(): Promise<Product[]> {
    const data = await parseJsonOrThrow<{ products: Product[] }>(await fetch('/api/products'));
    return data.products;
  },

  async getNotifications(): Promise<AppNotification[]> {
    const data = await parseJsonOrThrow<{ notifications: AppNotification[] }>(
      await fetch('/api/notifications')
    );
    return data.notifications;
  },

  async placeOrder(payload: {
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
    return parseJsonOrThrow(
      await fetch('/api/orders', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      })
    );
  },

  async trackOrder(orderId: string, phone: string): Promise<Order> {
    const url = `/api/orders/track/${encodeURIComponent(orderId.trim())}?phone=${encodeURIComponent(phone.trim())}`;
    const data = await parseJsonOrThrow<{ order: Order }>(await fetch(url));
    return data.order;
  },

  async askAiCustomerService(message: string): Promise<string> {
    const data = await parseJsonOrThrow<{ reply: string }>(
      await fetch('/api/chat/ai', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message }),
      })
    );
    return data.reply;
  },

  async getLiveChat(sessionId: string): Promise<LiveChatSession | null> {
    const data = await parseJsonOrThrow<{ session: LiveChatSession | null }>(
      await fetch(`/api/chat/live/${encodeURIComponent(sessionId)}`)
    );
    return data.session;
  },

  async sendLiveChat(payload: {
    sessionId: string;
    customerName: string;
    customerPhone?: string;
    text: string;
  }): Promise<LiveChatSession> {
    const data = await parseJsonOrThrow<{ session: LiveChatSession }>(
      await fetch('/api/chat/live', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      })
    );
    return data.session;
  },

  async setupAuth(adminPasscode: string, deliveryPasscode?: string): Promise<AuthSession> {
    return parseJsonOrThrow<AuthSession>(
      await fetch('/api/auth/setup', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ adminPasscode, deliveryPasscode }),
      })
    );
  },

  async login(role: 'admin' | 'delivery', passcode: string, riderId?: string): Promise<AuthSession> {
    return parseJsonOrThrow<AuthSession>(
      await fetch('/api/auth/login', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ role, passcode, riderId }),
      })
    );
  },

  async logout(token: string): Promise<void> {
    await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders(token) });
  },

  async getPublicRiders(): Promise<Array<{ id: string; name: string; area: string }>> {
    const data = await parseJsonOrThrow<{ riders: Array<{ id: string; name: string; area: string }> }>(
      await fetch('/api/delivery/riders-public')
    );
    return data.riders;
  },

  async getAdminOverview(token: string): Promise<{
    overview: AdminOverview;
    orders: Order[];
    products: Product[];
    customers: CustomerRecord[];
    riders: DeliveryRider[];
    smsLogs: SmsLog[];
    notifications: AppNotification[];
    chats: LiveChatSession[];
  }> {
    return parseJsonOrThrow(await fetch('/api/admin/overview', { headers: authHeaders(token) }));
  },

  async createProduct(
    token: string,
    payload: {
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
    }
  ): Promise<Product> {
    const data = await parseJsonOrThrow<{ product: Product }>(
      await fetch('/api/admin/products', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      })
    );
    return data.product;
  },

  async updateProduct(token: string, id: string, patch: Partial<Product>): Promise<Product> {
    const data = await parseJsonOrThrow<{ product: Product }>(
      await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(patch),
      })
    );
    return data.product;
  },

  async deleteProduct(token: string, id: string): Promise<void> {
    await parseJsonOrThrow(
      await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      })
    );
  },

  async updateOrderAdmin(
    token: string,
    orderId: string,
    patch: {
      status?: OrderStatus;
      assignedRiderId?: string;
      paymentStatus?: Order['paymentStatus'];
      note?: string;
    }
  ): Promise<{ order: Order; smsLog?: SmsLog }> {
    return parseJsonOrThrow(
      await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(patch),
      })
    );
  },

  async addRider(
    token: string,
    payload: { name: string; phone: string; area: string }
  ): Promise<DeliveryRider> {
    const data = await parseJsonOrThrow<{ rider: DeliveryRider }>(
      await fetch('/api/admin/riders', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      })
    );
    return data.rider;
  },

  async pushNotification(
    token: string,
    payload: { title: string; message: string }
  ): Promise<AppNotification> {
    const data = await parseJsonOrThrow<{ notification: AppNotification }>(
      await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      })
    );
    return data.notification;
  },

  async replyAdminChat(token: string, sessionId: string, text: string): Promise<LiveChatSession> {
    const data = await parseJsonOrThrow<{ session: LiveChatSession }>(
      await fetch(`/api/admin/chats/${encodeURIComponent(sessionId)}/reply`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ text }),
      })
    );
    return data.session;
  },

  async getDeliveryOrders(token: string): Promise<{ orders: Order[]; riderName: string }> {
    return parseJsonOrThrow(await fetch('/api/delivery/orders', { headers: authHeaders(token) }));
  },

  async updateDeliveryStatus(
    token: string,
    orderId: string,
    status: OrderStatus,
    note?: string
  ): Promise<{ order: Order; smsLog?: SmsLog }> {
    return parseJsonOrThrow(
      await fetch(`/api/delivery/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ status, note }),
      })
    );
  },
};
