import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Bell,
  Download,
  HardDrive,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AdminOverview,
  AppNotification,
  AuthSession,
  BootstrapStatus,
  CustomerRecord,
  DeliveryRider,
  LiveChatSession,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  SmsLog,
} from '../types';
import {
  ALLOWED_STATUS_TRANSITIONS,
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_META,
  buildOrdersCsv,
  formatBDT,
} from '../utils/commerce';
import { api } from '../utils/api';
import { GoogleDriveManager } from './GoogleDriveManager';

interface AdminPanelViewProps {
  bootstrap: BootstrapStatus | null;
  session: AuthSession | null;
  onAuthChange: (session: AuthSession | null) => void;
  onBootstrapRefresh: () => void;
  onStoreDataChanged: () => void;
}

type AdminTab = 'dashboard' | 'orders' | 'products' | 'customers' | 'chats' | 'sms' | 'drive' | 'guide';

const PRESET_IMAGES = [
  { label: 'হেডফোন', url: '/src/assets/images/product_headphones_pro_1798338770299.jpg' },
  { label: 'স্মার্টওয়াচ ও ইয়ারবাডস', url: '/src/assets/images/product_smartwatch_earbuds_1798338770316.jpg' },
  { label: 'ছেলেদের জ্যাকেট', url: '/src/assets/images/product_mens_streetwear_1798338771416.jpg' },
  { label: 'মেয়েদের ড্রেস', url: '/src/assets/images/product_womens_fashion_1798338770096.jpg' },
  { label: 'কসমেটিক্স সেট', url: '/src/assets/images/product_cosmetics_set_1798338769392.jpg' },
  { label: 'কম্বো ব্যানার', url: '/src/assets/images/hero_genz_banner_1798338771069.jpg' },
];

export function AdminPanelView({
  bootstrap,
  session,
  onAuthChange,
  onBootstrapRefresh,
  onStoreDataChanged,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [passcode, setPasscode] = useState('');
  const [deliveryPasscode, setDeliveryPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [riders, setRiders] = useState<DeliveryRider[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [chats, setChats] = useState<LiveChatSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  // Add Product Form
  const [newProdName, setNewProdName] = useState('');
  const [newProdCat, setNewProdCat] = useState<ProductCategory>('electronics');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('10');
  const [newProdSku, setNewProdSku] = useState('');
  const [newProdVariants, setNewProdVariants] = useState('Standard');
  const [newProdImage, setNewProdImage] = useState(PRESET_IMAGES[0].url);
  const [newProdDesc, setNewProdDesc] = useState('');

  // Add Rider Form
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderArea, setRiderArea] = useState('');

  // Push Notification Form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');

  // Chat Reply
  const [selectedChatId, setSelectedChatId] = useState('');
  const [replyText, setReplyText] = useState('');

  const isAdmin = session?.role === 'admin';

  const loadData = useCallback(async () => {
    if (!session || session.role !== 'admin') return;
    setLoading(true);
    setActionErr('');
    try {
      const data = await api.getAdminOverview(session.token);
      setOverview(data.overview);
      setOrders(data.orders);
      setProducts(data.products);
      setCustomers(data.customers);
      setRiders(data.riders);
      setSmsLogs(data.smsLogs);
      setNotifications(data.notifications);
      setChats(data.chats);
      if (data.chats.length > 0 && !selectedChatId) {
        setSelectedChatId(data.chats[0].sessionId);
      }
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'ডাটা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [session, selectedChatId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const nextSession = await api.setupAuth(passcode, deliveryPasscode || undefined);
      setPasscode('');
      setDeliveryPasscode('');
      onBootstrapRefresh();
      onAuthChange(nextSession);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'সেটআপ সম্পন্ন হয়নি।');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const nextSession = await api.login('admin', passcode);
      setPasscode('');
      onAuthChange(nextSession);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'লগইন ব্যর্থ হয়েছে।');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (session) await api.logout(session.token);
    onAuthChange(null);
  };

  const downloadCsv = () => {
    const csv = buildOrdersCsv(orders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `genz-today-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setActionMsg('বিক্রয় রিপোর্ট (CSV) ডাউনলোড শুরু হয়েছে।');
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setActionErr('');
    setActionMsg('');
    try {
      await api.createProduct(session.token, {
        name: newProdName,
        category: newProdCat,
        price: Number(newProdPrice),
        stock: Number(newProdStock),
        sku: newProdSku || `GZ-${Date.now().toString().slice(-4)}`,
        description: newProdDesc || `${newProdName} — ★G E N"Z TODAY★ অরিজিনাল কালেকশন।`,
        image: newProdImage,
        variants: newProdVariants.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setNewProdName('');
      setNewProdPrice('');
      setNewProdSku('');
      setNewProdDesc('');
      setActionMsg('নতুন পণ্য সফলভাবে যুক্ত হয়েছে।');
      onStoreDataChanged();
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'পণ্য যোগ হয়নি।');
    }
  };

  const handleStockAdjust = async (product: Product, delta: number) => {
    if (!session) return;
    try {
      await api.updateProduct(session.token, product.id, {
        stock: Math.max(0, product.stock + delta),
      });
      onStoreDataChanged();
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'স্টক আপডেট হয়নি।');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!session) return;
    try {
      await api.deleteProduct(session.token, product.id);
      setActionMsg(`"${product.name}" মুছে ফেলা হয়েছে।`);
      onStoreDataChanged();
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।');
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    patch: { status?: OrderStatus; assignedRiderId?: string; paymentStatus?: Order['paymentStatus'] }
  ) => {
    if (!session) return;
    setActionErr('');
    try {
      await api.updateOrderAdmin(session.token, orderId, patch);
      setActionMsg(`অর্ডার ${orderId} আপডেট হয়েছে ও SMS কিউ করা হয়েছে।`);
      onStoreDataChanged();
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'অর্ডার আপডেট হয়নি।');
    }
  };

  const handleAddRider = async (e: FormEvent) => {
    e.preventDefault();
    if (!session) return;
    try {
      await api.addRider(session.token, { name: riderName, phone: riderPhone, area: riderArea });
      setRiderName('');
      setRiderPhone('');
      setRiderArea('');
      setActionMsg('নতুন ডেলিভারি পার্টনার যুক্ত হয়েছেন।');
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'রাইডার যুক্ত হয়নি।');
    }
  };

  const handleSendNotif = async (e: FormEvent) => {
    e.preventDefault();
    if (!session) return;
    try {
      await api.pushNotification(session.token, { title: notifTitle, message: notifMessage });
      setNotifTitle('');
      setNotifMessage('');
      setActionMsg('সকল গ্রাহকের জন্য পুশ নোটিফিকেশন পাঠানো হয়েছে।');
      onStoreDataChanged();
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'নোটিফিকেশন পাঠানো যায়নি।');
    }
  };

  const handleReplyChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!session || !selectedChatId || !replyText.trim()) return;
    try {
      await api.replyAdminChat(session.token, selectedChatId, replyText.trim());
      setReplyText('');
      setActionMsg('গ্রাহককে উত্তর পাঠানো হয়েছে।');
      await loadData();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'উত্তর পাঠানো যায়নি।');
    }
  };

  // Auth Gate
  if (!isAdmin) {
    const needsFirstRunSetup = bootstrap && !bootstrap.adminConfigured;
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-2xl bg-white border border-[#F3D5DC] p-6 sm:p-8 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-[#FFF1F2] text-[#BE123C] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#1F1218] mb-1">
            {needsFirstRunSetup ? 'প্রথমবার অ্যাডমিন পাসকোড সেটআপ' : 'অ্যাডমিন প্যানেল লগইন'}
          </h1>
          <p className="text-xs text-[#6B525C] leading-relaxed mb-5">
            {needsFirstRunSetup
              ? 'নিরাপত্তার জন্য আপনার গোপন অ্যাডমিন ও ডেলিভারি পাসকোড তৈরি করুন। এটি এনক্রিপ্টেড (scrypt hash) অবস্থায় সার্ভারে সংরক্ষিত থাকবে।'
              : 'স্টোর ম্যানেজমেন্ট, দৈনিক রিপোর্ট, স্টক ও কাস্টমার ডাটাবেস দেখতে আপনার অ্যাডমিন পাসকোড দিন।'}
          </p>

          <form onSubmit={needsFirstRunSetup ? handleSetup : handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#5A3E49] mb-1">
                অ্যাডমিন পাসকোড (কমপক্ষে ৬ অক্ষর)
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
              />
            </div>

            {needsFirstRunSetup && (
              <div>
                <label htmlFor="delivery-pass" className="block text-xs font-semibold text-[#5A3E49] mb-1">
                  ডেলিভারি বয় পাসকোড (ঐচ্ছিক, ফাঁকা রাখলে উপরেরটিই হবে)
                </label>
                <input
                  id="delivery-pass"
                  type="password"
                  minLength={6}
                  value={deliveryPasscode}
                  onChange={(e) => setDeliveryPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
                />
              </div>
            )}

            {authError && (
              <p className="text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 disabled:opacity-60"
            >
              {authBusy
                ? 'প্রসেসিং...'
                : needsFirstRunSetup
                  ? 'নিরাপদ পাসকোড সেভ ও প্রবেশ করুন'
                  : 'লগইন করুন'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const maxDailyRevenue = Math.max(
    1,
    ...(overview?.dailySales.map((d) => d.revenue) ?? [1])
  );
  const selectedChat = chats.find((c) => c.sessionId === selectedChatId) ?? null;

  const navTabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: BarChart3 },
    { id: 'orders', label: `অর্ডার (${orders.length})`, icon: ShoppingCart },
    { id: 'products', label: `পণ্য ও স্টক`, icon: Package },
    { id: 'customers', label: `কাস্টমার`, icon: Users },
    { id: 'chats', label: `লাইভ চ্যাট`, icon: MessageSquare },
    { id: 'sms', label: 'SMS ও নোটিফিকেশন', icon: Bell },
    { id: 'drive', label: 'গুগল ড্রাইভ', icon: HardDrive },
    { id: 'guide', label: 'সিকিউরিটি ও গাইড', icon: ShieldCheck },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#F3D5DC]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F1218]">
            অ্যাডমিন কন্ট্রোল প্যানেল
          </h1>
          <p className="text-xs text-[#6B525C] mt-0.5">
            ★G E N&quot;Z TODAY★ · স্বাগতম, {session.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFF1F2] text-[#BE123C] text-xs font-semibold hover:bg-[#FFE4E6] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV রিপোর্ট</span>
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F3D5DC] bg-white text-[#5A3E49] text-xs font-semibold hover:bg-[#FFF1F2] whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F3D5DC] bg-white text-[#1F1218] text-xs font-semibold hover:bg-[#FEF2F2] hover:text-[#DC2626] whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="mb-4 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2.5 text-xs font-semibold text-[#166534]">
          {actionMsg}
        </div>
      )}
      {actionErr && (
        <div className="mb-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs font-semibold text-[#DC2626]">
          {actionErr}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {navTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setActionMsg('');
                  setActionErr('');
                }}
                className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 text-left transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white'
                    : 'bg-white border border-[#F3D5DC] text-[#5A3E49] hover:bg-[#FFF1F2] hover:text-[#BE123C]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 min-w-0">
          {tab === 'dashboard' && overview && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl bg-white border border-[#F3D5DC] p-4">
                  <p className="text-xs text-[#6B525C]">মোট বিক্রি</p>
                  <p className="font-mono tabular-nums text-xl font-bold text-[#BE123C] mt-1">
                    {formatBDT(overview.totalRevenue)}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#F3D5DC] p-4">
                  <p className="text-xs text-[#6B525C]">আজকের বিক্রি</p>
                  <p className="font-mono tabular-nums text-xl font-bold text-[#1F1218] mt-1">
                    {formatBDT(overview.todayRevenue)}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#F3D5DC] p-4">
                  <p className="text-xs text-[#6B525C]">পেন্ডিং অর্ডার</p>
                  <p className="font-mono tabular-nums text-xl font-bold text-[#1F1218] mt-1">
                    {overview.pendingOrders}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-[#F3D5DC] p-4">
                  <p className="text-xs text-[#6B525C]">লো-স্টক পণ্য</p>
                  <p className="font-mono tabular-nums text-xl font-bold text-[#DC2626] mt-1">
                    {overview.lowStockCount}
                  </p>
                </div>
              </div>

              {/* 7-day Daily Sales Chart */}
              <div className="rounded-xl bg-white border border-[#F3D5DC] p-5">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-base font-bold text-[#1F1218]">দৈনিক বিক্রির রিপোর্ট (গত ৭ দিন)</h2>
                  <span className="text-xs text-[#6B525C] tabular-nums">
                    কাস্টমার: {overview.customerCount}জন
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
                  {overview.dailySales.map((day) => {
                    const heightPct = Math.max(4, Math.round((day.revenue / maxDailyRevenue) * 100));
                    return (
                      <div key={day.date} className="flex flex-col items-center h-full justify-end">
                        <span className="font-mono tabular-nums text-[10px] text-[#6B525C] mb-1">
                          {day.revenue > 0 ? `${Math.round(day.revenue / 1000)}k` : '0'}
                        </span>
                        <div className="w-full max-w-[44px] bg-[#FFF1F2] rounded-t-md flex-1 flex items-end overflow-hidden">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-[#BE123C] to-[#EC4899] transition-all duration-300"
                            style={{ height: `${day.revenue > 0 ? heightPct : 3}%` }}
                            title={`${day.label}: ${formatBDT(day.revenue)} (${day.orders}টি অর্ডার)`}
                          />
                        </div>
                        <span className="text-[11px] text-[#5A3E49] mt-2 whitespace-nowrap">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="rounded-xl bg-white border border-[#F3D5DC] p-5">
                <h2 className="text-base font-bold text-[#1F1218] mb-4">পেমেন্ট গেটওয়ে সারসংক্ষেপ</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {overview.paymentBreakdown.map((pm) => {
                    const meta = PAYMENT_METHOD_META[pm.method];
                    return (
                      <div
                        key={pm.method}
                        className="rounded-xl border border-[#F3D5DC] overflow-hidden"
                      >
                        <div className="p-3 bg-white">
                          <p className="text-xs font-bold text-[#1F1218]">{meta.shortName}</p>
                          <p className="font-mono tabular-nums text-base font-semibold text-[#BE123C] mt-0.5">
                            {formatBDT(pm.amount)}
                          </p>
                        </div>
                        <div className={`bg-gradient-to-r ${meta.gradientClass} px-3 py-1 text-[10px] font-semibold text-white tabular-nums`}>
                          {pm.count}টি অর্ডার
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="rounded-xl bg-white border border-[#F3D5DC] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#F3D5DC] flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F1218]">সকল অর্ডার ম্যানেজমেন্ট</h2>
                <span className="text-xs text-[#6B525C] tabular-nums">{orders.length}টি অর্ডার</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FFF5F7] text-[#5A3E49] border-b border-[#F3D5DC]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">অর্ডার ও গ্রাহক</th>
                      <th className="py-3 px-4 font-semibold">পেমেন্ট</th>
                      <th className="py-3 px-4 font-semibold text-right">মোট</th>
                      <th className="py-3 px-4 font-semibold">ডেলিভারি ম্যান</th>
                      <th className="py-3 px-4 font-semibold">অবস্থা পরিবর্তন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FCE7EC]">
                    {orders.map((order) => {
                      const nextStatuses = ALLOWED_STATUS_TRANSITIONS[order.status];
                      return (
                        <tr key={order.id} className="hover:bg-[#FFFBFB]">
                          <td className="py-3 px-4">
                            <p className="font-mono font-semibold text-[#1F1218]">{order.id}</p>
                            <p className="text-[#5A3E49]">{order.customerName} · {order.phone}</p>
                            <p className="text-[11px] text-[#8B6A76] truncate max-w-[200px]">{order.address}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#1F1218]">
                              {PAYMENT_METHOD_META[order.paymentMethod].shortName}
                            </p>
                            {order.trxId && (
                              <p className="font-mono text-[11px] text-[#6B525C]">{order.trxId}</p>
                            )}
                            {order.paymentStatus === 'pending_verification' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleOrderUpdate(order.id, { paymentStatus: 'paid' })
                                }
                                className="mt-1 text-[11px] font-semibold text-[#15803D] underline"
                              >
                                পেমেন্ট ভেরিফাই করুন
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#BE123C]">
                            {formatBDT(order.total)}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`${order.id} এর রাইডার`}
                              value={order.assignedRiderId || ''}
                              onChange={(e) =>
                                void handleOrderUpdate(order.id, { assignedRiderId: e.target.value })
                              }
                              className="px-2 py-1.5 rounded-md border border-[#F3D5DC] bg-white text-xs"
                            >
                              <option value="">নির্বাচন করুন</option>
                              {riders.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#1F1218] mb-1">
                              {ORDER_STATUS_LABELS[order.status]}
                            </p>
                            {nextStatuses.length > 0 && (
                              <select
                                aria-label={`${order.id} স্ট্যাটাস আপডেট`}
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void handleOrderUpdate(order.id, {
                                      status: e.target.value as OrderStatus,
                                    });
                                  }
                                }}
                                className="px-2 py-1 rounded-md border border-[#F3D5DC] bg-[#FFF5F7] text-[11px]"
                              >
                                <option value="">পরবর্তী ধাপ...</option>
                                {nextStatuses.map((st) => (
                                  <option key={st} value={st}>
                                    {ORDER_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-6">
              {/* Add Product Form */}
              <form
                onSubmit={handleAddProduct}
                className="rounded-xl bg-white border border-[#F3D5DC] p-5 space-y-4"
              >
                <h2 className="text-base font-bold text-[#1F1218] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#E11D48]" />
                  <span>নতুন পণ্য যোগ করুন</span>
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="পণ্যের নাম *"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm"
                  />
                  <select
                    value={newProdCat}
                    onChange={(e) => setNewProdCat(e.target.value as ProductCategory)}
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm bg-white"
                  >
                    <option value="electronics">ইলেকট্রনিক্স</option>
                    <option value="mens">ছেলেদের ফ্যাশন</option>
                    <option value="womens">মেয়েদের ফ্যাশন</option>
                    <option value="cosmetics">কসমেটিক্স</option>
                    <option value="combo">স্পেশাল কম্বো</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    placeholder="মূল্য (৳) *"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm font-mono"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    placeholder="স্টক সংখ্যা"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm font-mono"
                  />
                  <input
                    type="text"
                    value={newProdVariants}
                    onChange={(e) => setNewProdVariants(e.target.value)}
                    placeholder="সাইজ/রঙ (কমা দিয়ে: M, L, XL)"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm"
                  />
                  <select
                    value={newProdImage}
                    onChange={(e) => setNewProdImage(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm bg-white"
                  >
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        ছবি: {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder="পণ্যের সংক্ষিপ্ত বিবরণ"
                  className="w-full px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-xs font-semibold hover:brightness-105"
                >
                  পণ্য সংরক্ষণ করুন
                </button>
              </form>

              {/* Inventory List */}
              <div className="rounded-xl bg-white border border-[#F3D5DC] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#F3D5DC]">
                  <h2 className="text-base font-bold text-[#1F1218]">স্টক ম্যানেজমেন্ট তালিকা</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FFF5F7] text-[#5A3E49] border-b border-[#F3D5DC]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">পণ্য</th>
                        <th className="py-3 px-4 font-semibold">ক্যাটাগরি</th>
                        <th className="py-3 px-4 font-semibold text-right">দাম</th>
                        <th className="py-3 px-4 font-semibold text-center">স্টক নিয়ন্ত্রণ</th>
                        <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FCE7EC]">
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#1F1218]">{p.name}</p>
                            <p className="font-mono text-[11px] text-[#8B6A76]">{p.sku}</p>
                          </td>
                          <td className="py-3 px-4 text-[#5A3E49]">{CATEGORY_LABELS[p.category]}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                            {formatBDT(p.price)}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleStockAdjust(p, -1)}
                                className="w-7 h-7 rounded border border-[#F3D5DC] hover:bg-[#FFF1F2] font-bold"
                              >
                                -
                              </button>
                              <span
                                className={`font-mono tabular-nums w-8 text-center font-semibold ${
                                  p.stock <= 5 ? 'text-[#DC2626]' : 'text-[#1F1218]'
                                }`}
                              >
                                {p.stock}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleStockAdjust(p, 5)}
                                className="w-7 h-7 rounded border border-[#F3D5DC] hover:bg-[#FFF1F2] font-semibold"
                              >
                                +5
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(p)}
                              className="p-1.5 text-[#9A7B86] hover:text-[#DC2626]"
                              aria-label={`${p.name} মুছুন`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-white border border-[#F3D5DC] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#F3D5DC]">
                  <h2 className="text-base font-bold text-[#1F1218]">কাস্টমার ডাটাবেস ({customers.length}জন)</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FFF5F7] text-[#5A3E49] border-b border-[#F3D5DC]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">নাম</th>
                        <th className="py-3 px-4 font-semibold">মোবাইল</th>
                        <th className="py-3 px-4 font-semibold">ঠিকানা</th>
                        <th className="py-3 px-4 font-semibold text-right">মোট অর্ডার</th>
                        <th className="py-3 px-4 font-semibold text-right">মোট খরচ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FCE7EC]">
                      {customers.map((c) => (
                        <tr key={c.phone}>
                          <td className="py-3 px-4 font-semibold text-[#1F1218]">{c.name}</td>
                          <td className="py-3 px-4 font-mono tabular-nums">{c.phone}</td>
                          <td className="py-3 px-4 text-[#5A3E49] max-w-[220px] truncate">{c.address}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{c.totalOrders}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#BE123C]">
                            {formatBDT(c.totalSpent)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Add Delivery Rider */}
              <form
                onSubmit={handleAddRider}
                className="rounded-xl bg-white border border-[#F3D5DC] p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#1F1218]">ডেলিভারি টিম ও নতুন রাইডার যোগ</h2>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={riderName}
                    onChange={(e) => setRiderName(e.target.value)}
                    placeholder="রাইডারের নাম"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-xs"
                  />
                  <input
                    type="tel"
                    required
                    value={riderPhone}
                    onChange={(e) => setRiderPhone(e.target.value)}
                    placeholder="মোবাইল (017XXXXXXXX)"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-xs font-mono"
                  />
                  <input
                    type="text"
                    required
                    value={riderArea}
                    onChange={(e) => setRiderArea(e.target.value)}
                    placeholder="এলাকা (যেমন: উত্তরা)"
                    className="px-3 py-2 rounded-lg border border-[#F3D5DC] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#BE123C] text-white text-xs font-semibold hover:bg-[#9F1239]"
                >
                  রাইডার যুক্ত করুন
                </button>
              </form>
            </div>
          )}

          {tab === 'chats' && (
            <div className="rounded-xl bg-white border border-[#F3D5DC] overflow-hidden grid md:grid-cols-12 min-h-[420px]">
              <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#F3D5DC] bg-[#FFFBFB]">
                <div className="px-4 py-3 border-b border-[#F3D5DC] text-sm font-bold text-[#1F1218]">
                  লাইভ চ্যাট ইনবক্স ({chats.length})
                </div>
                <div className="divide-y divide-[#FCE7EC]">
                  {chats.map((ch) => (
                    <button
                      key={ch.sessionId}
                      type="button"
                      onClick={() => setSelectedChatId(ch.sessionId)}
                      className={`w-full text-left px-4 py-3 transition-colors ${
                        selectedChatId === ch.sessionId ? 'bg-[#FFF1F2]' : 'hover:bg-white'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#1F1218] flex items-center justify-between">
                        <span>{ch.customerName}</span>
                        {ch.unreadByAdmin > 0 && (
                          <span className="text-[10px] font-mono text-white bg-[#E11D48] px-1.5 py-0.5 rounded">
                            {ch.unreadByAdmin}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#6B525C] truncate mt-0.5">
                        {ch.messages[ch.messages.length - 1]?.text || ''}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-8 flex flex-col">
                {selectedChat ? (
                  <>
                    <div className="px-4 py-3 border-b border-[#F3D5DC] text-xs font-semibold text-[#1F1218]">
                      {selectedChat.customerName}
                      {selectedChat.customerPhone && ` · ${selectedChat.customerPhone}`}
                    </div>
                    <div className="flex-1 p-4 space-y-2.5 overflow-y-auto bg-[#FFFBFB]">
                      {selectedChat.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] px-3.5 py-2 rounded-xl text-xs ${
                              m.sender === 'admin'
                                ? 'bg-[#BE123C] text-white'
                                : 'bg-white border border-[#F3D5DC] text-[#1F1218]'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleReplyChat} className="p-3 border-t border-[#F3D5DC] flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="গ্রাহকের উত্তর লিখুন..."
                        className="flex-1 px-3 py-2 rounded-lg border border-[#F3D5DC] text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#BE123C] text-white text-xs font-semibold"
                      >
                        পাঠান
                      </button>
                    </form>
                  </>
                ) : (
                  <p className="m-auto text-sm text-[#6B525C] p-6">বাম পাশ থেকে একটি চ্যাট নির্বাচন করুন।</p>
                )}
              </div>
            </div>
          )}

          {tab === 'sms' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSendNotif}
                className="rounded-xl bg-white border border-[#F3D5DC] p-5 space-y-3"
              >
                <h2 className="text-base font-bold text-[#1F1218]">নতুন পুশ নোটিফিকেশন পাঠান</h2>
                <input
                  type="text"
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="শিরোনাম (যেমন: ঈদ ধামাকা ২০% ছাড়!)"
                  className="w-full px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm"
                />
                <textarea
                  rows={2}
                  required
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="বিস্তারিত বার্তা লিখুন..."
                  className="w-full px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-xs font-semibold"
                >
                  নোটিফিকেশন প্রকাশ করুন
                </button>
              </form>

              <div className="rounded-xl bg-white border border-[#F3D5DC] p-5">
                <h2 className="text-base font-bold text-[#1F1218] mb-3">
                  স্বয়ংক্রিয় কনফার্মেশন SMS লগ ({smsLogs.length})
                </h2>
                <div className="divide-y divide-[#FCE7EC] text-xs">
                  {smsLogs.slice(0, 15).map((log) => (
                    <div key={log.id} className="py-3">
                      <div className="flex flex-wrap justify-between gap-2 mb-1">
                        <span className="font-mono font-semibold text-[#1F1218]">
                          {log.orderId} · {log.phone}
                        </span>
                        <span className={log.status === 'sent' ? 'text-[#15803D] font-semibold' : 'text-[#9F1239]'}>
                          {log.status === 'sent' ? 'পাঠানো হয়েছে' : 'সার্ভারে কিউড (API অপেক্ষায়)'}
                        </span>
                      </div>
                      <p className="text-[#5A3E49]">{log.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-white border border-[#F3D5DC] p-5">
                <h2 className="text-sm font-bold text-[#1F1218] mb-3">সাম্প্রতিক নোটিফিকেশনসমূহ</h2>
                <div className="space-y-2 text-xs">
                  {notifications.slice(0, 8).map((n) => (
                    <div key={n.id} className="border-b border-[#FCE7EC] pb-2 last:border-b-0">
                      <p className="font-semibold text-[#1F1218]">{n.title}</p>
                      <p className="text-[#6B525C]">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'drive' && (
            <GoogleDriveManager orders={orders} products={products} adminName={session.name} />
          )}

          {tab === 'guide' && (
            <div className="rounded-xl bg-white border border-[#F3D5DC] p-6 space-y-5 text-sm leading-relaxed">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1F1218] mb-1">
                  সিকিউরিটি চেকলিস্ট ও সহজ সেটআপ গাইড
                </h2>
                <p className="text-xs text-[#6B525C]">
                  ★G E N&quot;Z TODAY★ এর সকল কোড নিরাপদ ও হোস্টিং-রেডি অবস্থায় সাজানো হয়েছে।
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#FFF5F7] border border-[#F3D5DC] p-3.5">
                  <p className="font-bold text-[#9F1239] mb-1">অন্তর্ভুক্ত নিরাপত্তা ব্যবস্থা</p>
                  <ul className="space-y-1 text-[#4B3640]">
                    <li>• সকল পাসকোড scrypt ও random salt দিয়ে হ্যাশ করা</li>
                    <li>• অর্ডারের দাম ও স্টক সবসময় সার্ভারে পুনরায় যাচাই হয়</li>
                    <li>• রেট লিমিটিং ও সিকিউরিটি HTTP হেডার যুক্ত</li>
                    <li>• API কী কখনো ব্রাউজারে পাঠানো হয় না</li>
                  </ul>
                </div>
                <div className="rounded-lg bg-[#FFF5F7] border border-[#F3D5DC] p-3.5">
                  <p className="font-bold text-[#9F1239] mb-1">গুরুত্বপূর্ণ ফাইলের অবস্থান</p>
                  <ul className="space-y-1 text-[#4B3640] font-mono text-[11px]">
                    <li>• server.ts (API ও Gemini AI সার্ভার)</li>
                    <li>• server/store.ts (ডাটাবেস ও অর্ডার লজিক)</li>
                    <li>• src/components/* (স্টোর, অ্যাডমিন ও ডেলিভারি UI)</li>
                    <li>• .env.example (পেমেন্ট ও SMS কী এর তালিকা)</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-lg bg-[#FFFBFB] border border-[#F3D5DC] p-4 text-xs space-y-2 text-[#4B3640]">
                <p className="font-bold text-[#1F1218]">সহজে লাইভ হোস্টিং করার ৩টি ধাপ:</p>
                <p>১. এই প্ল্যাটফর্মেই Publish বাটনে ক্লিক করে সরাসরি লাইভ লিংক তৈরি করুন।</p>
                <p>২. Settings → Secrets প্যানেলে আপনার <span className="font-mono">GEMINI_API_KEY</span>, <span className="font-mono">ADMIN_PASSCODE</span>, এবং SMS/Payment গেটওয়ে কী যোগ করুন।</p>
                <p>৩. নিজের কম্পিউটারে চালাতে চাইলে কোডটি ZIP ডাউনলোড করে <span className="font-mono">VS Code</span> এ খুলে <span className="font-mono">npm install</span> ও <span className="font-mono">npm run dev</span> চালান।</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
