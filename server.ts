import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { store } from './server/store.ts';
import type { DeliveryZone, OrderStatus, PaymentMethod, ProductCategory } from './src/types.ts';
import { CATEGORY_LABELS, formatBDT } from './src/utils/commerce.ts';

interface SessionRecord {
  token: string;
  role: 'admin' | 'delivery';
  name: string;
  riderId?: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const sessions = new Map<string, SessionRecord>();

// Lightweight in-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);
    if (!existing || existing.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({ error: 'অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।' });
      return;
    }
    existing.count += 1;
    next();
  };
}

function extractSession(req: Request): SessionRecord | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function requireRole(allowed: Array<'admin' | 'delivery'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const session = extractSession(req);
    if (!session || !allowed.includes(session.role)) {
      res.status(401).json({ error: 'অনুমোদিত লগইন প্রয়োজন।' });
      return;
    }
    (req as Request & { authSession: SessionRecord }).authSession = session;
    next();
  };
}

// Shared Gemini AI Client (server-side only)
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY এখনো সেট করা হয়নি। Settings > Secrets প্যানেল থেকে API কী যোগ করুন।');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function createServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (iframe-friendly: omit X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  // Public health & bootstrap status
  app.get('/api/bootstrap/status', (_req, res) => {
    res.json(store.getBootstrapStatus());
  });

  // Public storefront catalog & notifications
  app.get('/api/products', (_req, res) => {
    res.json({ products: store.listProducts(false) });
  });

  app.get('/api/notifications', (_req, res) => {
    res.json({ notifications: store.listNotifications().slice(0, 20) });
  });

  // Public order creation (server recalculates totals & validates stock)
  app.post('/api/orders', rateLimit('order', 20, 60_000), async (req, res) => {
    try {
      const body = req.body ?? {};
      const validZones: DeliveryZone[] = ['dhaka', 'outside_dhaka'];
      const validPayments: PaymentMethod[] = ['bkash', 'nagad', 'rocket', 'upay', 'card', 'cod'];
      if (!validZones.includes(body.zone)) {
        res.status(400).json({ error: 'ডেলিভারি এলাকা নির্বাচন করুন।' });
        return;
      }
      if (!validPayments.includes(body.paymentMethod)) {
        res.status(400).json({ error: 'পেমেন্ট মেথড নির্বাচন করুন।' });
        return;
      }

      const result = await store.createOrder({
        customerName: String(body.customerName ?? ''),
        phone: String(body.phone ?? ''),
        address: String(body.address ?? ''),
        zone: body.zone,
        note: body.note ? String(body.note) : undefined,
        items: Array.isArray(body.items) ? body.items : [],
        paymentMethod: body.paymentMethod,
        trxId: body.trxId ? String(body.trxId) : undefined,
        senderNumber: body.senderNumber ? String(body.senderNumber) : undefined,
        couponCode: body.couponCode ? String(body.couponCode) : undefined,
      });

      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'অর্ডার তৈরি করা যায়নি।' });
    }
  });

  // Public order tracking (requires order ID + phone match)
  app.get('/api/orders/track/:orderId', rateLimit('track', 30, 60_000), (req, res) => {
    const phone = String(req.query.phone ?? '');
    if (phone.replace(/\D/g, '').length < 4) {
      res.status(400).json({ error: 'নিরাপত্তার জন্য অর্ডারের মোবাইল নম্বর বা শেষ ৪ ডিজিট দিন।' });
      return;
    }
    const order = store.trackOrder(String(req.params.orderId), phone);
    if (!order) {
      res.status(404).json({ error: 'এই অর্ডার আইডি ও মোবাইল নম্বরের কোনো অর্ডার পাওয়া যায়নি।' });
      return;
    }
    res.json({ order });
  });

  // Public AI Customer Service endpoint (Gemini Helium via Interactions API)
  app.post('/api/chat/ai', rateLimit('ai', 15, 60_000), async (req, res) => {
    try {
      const prompt = String(req.body?.message ?? '').trim().slice(0, 600);
      if (!prompt) {
        res.status(400).json({ error: 'আপনার প্রশ্নটি লিখুন।' });
        return;
      }

      const catalogSummary = store
        .listProducts(false)
        .map(
          (p) =>
            `- ${p.name} (${CATEGORY_LABELS[p.category]}): মূল্য ${formatBDT(p.price)}, স্টক: ${p.stock}টি, ভ্যারিয়েন্ট: ${p.variants.join(', ')}`
        )
        .join('\n');

      const ai = getGeminiClient();
      const systemInstruction = `তুমি ★G E N"Z TODAY★ অনলাইন শপের বিনয়ী, দ্রুত ও সহায়ক বাংলা AI কাস্টমার সার্ভিস প্রতিনিধি।
আমাদের পণ্য তালিকা:
${catalogSummary}

দোকানের নীতিমালা:
- পেমেন্ট মাধ্যম: বিকাশ, নগদ, রকেট, উপায়, ভিসা/মাস্টারকার্ড এবং ক্যাশ অন ডেলিভারি।
- ডেলিভারি চার্জ: ঢাকার ভেতরে ৳৭০, ঢাকার বাইরে ৳১৩০। ৳৩,৫০০+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি।
- কুপন: GENZ10 (১০% ছাড়, ন্যূনতম ৳১,০০০), WELCOME200 (৳২০০ ছাড়, ন্যূনতম ৳১,৫০০)।
- ডেলিভারি সময়: ঢাকায় ২৪-৪৮ ঘণ্টা, ঢাকার বাইরে ২-৪ কার্যদিবস।
- অর্ডার ট্র্যাক করতে "অর্ডার ট্র্যাক" ট্যাবে Order ID ও মোবাইল নম্বর দিতে বলো।
- সরাসরি মালিকের সাথে কথা বলতে চাইলে চ্যাটের "মালিকের সাথে লাইভ চ্যাট" ট্যাব ব্যবহার করতে বলো।
সবসময় সহজ, সংক্ষিপ্ত ও প্রাঞ্জল বাংলায় উত্তর দাও (সর্বোচ্চ ৪-৫ লাইন)।`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'AI থেকে উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।' });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI কাস্টমার সার্ভিস সাময়িকভাবে অনুপলব্ধ।';
      res.status(500).json({ error: msg });
    }
  });

  // Public Live Chat with owner
  app.get('/api/chat/live/:sessionId', (req, res) => {
    const session = store.getChatSession(String(req.params.sessionId));
    res.json({ session });
  });

  app.post('/api/chat/live', rateLimit('chat', 30, 60_000), (req, res) => {
    try {
      const body = req.body ?? {};
      const session = store.addCustomerChatMessage({
        sessionId: String(body.sessionId ?? ''),
        customerName: String(body.customerName ?? 'গ্রাহক'),
        customerPhone: body.customerPhone ? String(body.customerPhone) : undefined,
        text: String(body.text ?? ''),
      });
      res.status(201).json({ session });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'বার্তা পাঠানো যায়নি।' });
    }
  });

  // One-time secure first-run setup (locks permanently once configured or env-locked)
  app.post('/api/auth/setup', rateLimit('auth', 10, 60_000), (req, res) => {
    try {
      const adminPasscode = String(req.body?.adminPasscode ?? '');
      const deliveryPasscode = req.body?.deliveryPasscode ? String(req.body.deliveryPasscode) : undefined;
      store.setupPasscodes(adminPasscode, deliveryPasscode);

      const token = crypto.randomBytes(32).toString('hex');
      const session: SessionRecord = {
        token,
        role: 'admin',
        name: 'সুপার অ্যাডমিন',
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
      sessions.set(token, session);
      res.status(201).json({ token, role: session.role, name: session.name });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'সেটআপ সম্পন্ন হয়নি।' });
    }
  });

  // Login for Admin & Delivery Boy
  app.post('/api/auth/login', rateLimit('auth', 15, 60_000), (req, res) => {
    const role = req.body?.role === 'delivery' ? 'delivery' : 'admin';
    const passcode = String(req.body?.passcode ?? '');
    const riderId = req.body?.riderId ? String(req.body.riderId) : undefined;

    const status = store.getBootstrapStatus();
    if (role === 'admin' && !status.adminConfigured) {
      res.status(409).json({ error: 'প্রথমে অ্যাডমিন পাসকোড সেটআপ করুন।' });
      return;
    }

    if (!passcode || !store.verifyPasscode(role, passcode)) {
      res.status(401).json({ error: 'পাসকোড সঠিক নয়।' });
      return;
    }

    const riders = store.listRiders();
    const matchedRider = role === 'delivery' ? riders.find((r) => r.id === riderId) ?? riders[0] : undefined;

    const token = crypto.randomBytes(32).toString('hex');
    const session: SessionRecord = {
      token,
      role,
      name: role === 'admin' ? 'সুপার অ্যাডমিন' : matchedRider?.name ?? 'ডেলিভারি পার্টনার',
      riderId: matchedRider?.id,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    sessions.set(token, session);
    res.json({ token, role: session.role, name: session.name, riderId: session.riderId });
  });

  app.post('/api/auth/logout', (req, res) => {
    const session = extractSession(req);
    if (session) sessions.delete(session.token);
    res.json({ ok: true });
  });

  // Public list of active riders (names & areas only for login dropdown — no phone exposure)
  app.get('/api/delivery/riders-public', (_req, res) => {
    res.json({
      riders: store.listRiders().map((r) => ({ id: r.id, name: r.name, area: r.area })),
    });
  });

  // Protected Admin routes
  app.get('/api/admin/overview', requireRole(['admin']), (_req, res) => {
    res.json({
      overview: store.getOverview(),
      orders: store.listOrders(),
      products: store.listProducts(true),
      customers: store.getCustomers(),
      riders: store.listRiders(),
      smsLogs: store.listSmsLogs(),
      notifications: store.listNotifications(),
      chats: store.listChats(),
    });
  });

  app.post('/api/admin/products', requireRole(['admin']), (req, res) => {
    try {
      const body = req.body ?? {};
      const validCats: ProductCategory[] = ['electronics', 'mens', 'womens', 'cosmetics', 'combo'];
      if (!validCats.includes(body.category)) {
        res.status(400).json({ error: 'সঠিক ক্যাটাগরি নির্বাচন করুন।' });
        return;
      }
      const product = store.createProduct({
        name: String(body.name ?? ''),
        category: body.category,
        price: Number(body.price),
        compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : undefined,
        stock: Number(body.stock),
        sku: String(body.sku ?? ''),
        description: String(body.description ?? ''),
        image: String(body.image ?? '/src/assets/images/hero_genz_banner_1798338771069.jpg'),
        variants: Array.isArray(body.variants)
          ? body.variants.map(String)
          : String(body.variants ?? 'Standard').split(',').map((s) => s.trim()),
        tag: body.tag ? String(body.tag) : undefined,
        specs: Array.isArray(body.specs) ? body.specs.map(String) : undefined,
      });
      res.status(201).json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'পণ্য যোগ করা যায়নি।' });
    }
  });

  app.patch('/api/admin/products/:id', requireRole(['admin']), (req, res) => {
    try {
      const product = store.updateProduct(String(req.params.id), req.body ?? {});
      res.json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'আপডেট করা যায়নি।' });
    }
  });

  app.delete('/api/admin/products/:id', requireRole(['admin']), (req, res) => {
    try {
      store.deleteProduct(String(req.params.id));
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।' });
    }
  });

  app.patch('/api/admin/orders/:id', requireRole(['admin']), async (req, res) => {
    try {
      const body = req.body ?? {};
      const validStatuses: OrderStatus[] = [
        'pending',
        'confirmed',
        'packed',
        'shipped',
        'out_for_delivery',
        'delivered',
        'cancelled',
      ];
      if (body.status && !validStatuses.includes(body.status)) {
        res.status(400).json({ error: 'অবৈধ অর্ডার স্ট্যাটাস।' });
        return;
      }
      const session = (req as Request & { authSession: SessionRecord }).authSession;
      const result = await store.updateOrder(
        String(req.params.id),
        {
          status: body.status,
          assignedRiderId: body.assignedRiderId !== undefined ? String(body.assignedRiderId) : undefined,
          paymentStatus: body.paymentStatus,
          note: body.note ? String(body.note) : undefined,
        },
        session.name
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'অর্ডার আপডেট হয়নি।' });
    }
  });

  app.post('/api/admin/riders', requireRole(['admin']), (req, res) => {
    try {
      const rider = store.addRider({
        name: String(req.body?.name ?? ''),
        phone: String(req.body?.phone ?? ''),
        area: String(req.body?.area ?? ''),
      });
      res.status(201).json({ rider });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'রাইডার যোগ করা যায়নি।' });
    }
  });

  app.post('/api/admin/notifications', requireRole(['admin']), (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    if (!title || !message) {
      res.status(400).json({ error: 'শিরোনাম ও বার্তা উভয়ই লিখুন।' });
      return;
    }
    const notification = store.pushNotification({ title, message, type: 'promo' });
    res.status(201).json({ notification });
  });

  app.post('/api/admin/chats/:sessionId/reply', requireRole(['admin']), (req, res) => {
    try {
      const session = store.replyAdminChat(String(req.params.sessionId), String(req.body?.text ?? ''));
      res.json({ session });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'উত্তর পাঠানো যায়নি।' });
    }
  });

  // Protected Delivery Boy routes
  app.get('/api/delivery/orders', requireRole(['delivery', 'admin']), (req, res) => {
    const session = (req as Request & { authSession: SessionRecord }).authSession;
    const orders =
      session.role === 'admin' ? store.listOrders() : store.listOrdersForRider(session.riderId);
    res.json({ orders, riderName: session.name });
  });

  app.patch('/api/delivery/orders/:id/status', requireRole(['delivery', 'admin']), async (req, res) => {
    try {
      const session = (req as Request & { authSession: SessionRecord }).authSession;
      const status = String(req.body?.status ?? '') as OrderStatus;
      const allowedDeliveryStatuses: OrderStatus[] = ['out_for_delivery', 'delivered', 'cancelled'];
      if (!allowedDeliveryStatuses.includes(status)) {
        res.status(400).json({ error: 'ডেলিভারি ম্যান শুধু রওনা, সম্পন্ন বা বাতিল স্ট্যাটাস দিতে পারবেন।' });
        return;
      }
      const result = await store.updateOrder(
        String(req.params.id),
        { status, note: req.body?.note ? String(req.body.note) : undefined },
        session.name,
        session.role === 'delivery' ? session.riderId : undefined
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'স্ট্যাটাস আপডেট হয়নি।' });
    }
  });

  // Static assets / Vite middleware
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`GENZ TODAY server listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
