import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, LogOut, MapPin, Phone, RefreshCw, Truck } from 'lucide-react';
import type { AuthSession, BootstrapStatus, Order, OrderStatus } from '../types';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_META, formatBDT } from '../utils/commerce';
import { api } from '../utils/api';

interface DeliveryPanelViewProps {
  bootstrap: BootstrapStatus | null;
  session: AuthSession | null;
  onAuthChange: (session: AuthSession | null) => void;
  onStoreDataChanged: () => void;
}

export function DeliveryPanelView({
  bootstrap,
  session,
  onAuthChange,
  onStoreDataChanged,
}: DeliveryPanelViewProps) {
  const [riders, setRiders] = useState<Array<{ id: string; name: string; area: string }>>([]);
  const [selectedRiderId, setSelectedRiderId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [riderName, setRiderName] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void api
      .getPublicRiders()
      .then((list) => {
        setRiders(list);
        if (list.length > 0) setSelectedRiderId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const isAuthorized = session && (session.role === 'delivery' || session.role === 'admin');

  const loadOrders = useCallback(async () => {
    if (!session || (session.role !== 'delivery' && session.role !== 'admin')) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getDeliveryOrders(session.token);
      setOrders(res.orders);
      setRiderName(res.riderName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার তালিকা আনা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const next = await api.login('delivery', passcode, selectedRiderId || undefined);
      setPasscode('');
      onAuthChange(next);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'পাসকোড সঠিক নয়।');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStatusUpdate = async (orderId: string, status: OrderStatus) => {
    if (!session) return;
    setError('');
    setFeedback('');
    try {
      await api.updateDeliveryStatus(session.token, orderId, status);
      setFeedback(`অর্ডার ${orderId} এখন "${ORDER_STATUS_LABELS[status]}" অবস্থায় আছে ও কাস্টমারকে SMS কিউ হয়েছে।`);
      onStoreDataChanged();
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'স্ট্যাটাস আপডেট করা যায়নি।');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-2xl bg-white border border-[#F3D5DC] p-6 sm:p-8 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-[#FFF1F2] text-[#BE123C] flex items-center justify-center mb-4">
            <Truck className="w-5 h-5" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#1F1218] mb-1">
            ডেলিভারি বয় প্যানেল লগইন
          </h1>
          <p className="text-xs text-[#6B525C] leading-relaxed mb-5">
            {bootstrap && !bootstrap.deliveryConfigured
              ? 'প্রথমে অ্যাডমিন প্যানেল থেকে অ্যাডমিন ও ডেলিভারি পাসকোড সেটআপ করে নিন।'
              : 'আপনার নাম নির্বাচন করে নির্ধারিত পাসকোড দিন এবং আজকের ডেলিভারি অর্ডার দেখুন।'}
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="rider-select" className="block text-xs font-semibold text-[#5A3E49] mb-1">
                রাইডার নির্বাচন করুন
              </label>
              <select
                id="rider-select"
                value={selectedRiderId}
                onChange={(e) => setSelectedRiderId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] bg-white text-sm"
              >
                {riders.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} — {r.area}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rider-pass" className="block text-xs font-semibold text-[#5A3E49] mb-1">
                ডেলিভারি পাসকোড
              </label>
              <input
                id="rider-pass"
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] text-sm"
              />
            </div>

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
              {authBusy ? 'লগইন হচ্ছে...' : 'ডেলিভারি প্যানেলে প্রবেশ করুন'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#F3D5DC]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F1218]">ডেলিভারি পার্টনার প্যানেল</h1>
          <p className="text-xs text-[#6B525C] mt-0.5">
            দায়িত্বপ্রাপ্ত: {riderName || session.name} · নির্ধারিত অর্ডার: {orders.length}টি
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadOrders()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F3D5DC] bg-white text-xs font-semibold text-[#5A3E49] hover:bg-[#FFF1F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await api.logout(session.token);
              onAuthChange(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F3D5DC] bg-white text-xs font-semibold hover:text-[#DC2626]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-4 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2.5 text-xs font-semibold text-[#166534]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-xl bg-white border border-[#F3D5DC] p-10 text-center">
          <Truck className="w-9 h-9 text-[#F3C6D0] mx-auto mb-2" />
          <p className="text-base font-semibold text-[#1F1218]">এই মুহূর্তে কোনো নির্ধারিত অর্ডার নেই</p>
          <p className="text-xs text-[#6B525C] mt-1">অ্যাডমিন অর্ডার অ্যাসাইন করলে এখানে দেখা যাবে।</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl bg-white border border-[#F3D5DC] p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[#6B525C]">{order.id}</p>
                  <h2 className="text-base font-bold text-[#1F1218]">{order.customerName}</h2>
                </div>
                <span className="text-xs font-semibold text-[#BE123C]">
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[#5A3E49]">
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#E11D48] shrink-0 mt-0.5" />
                  <span>{order.address}</span>
                </p>
                <p className="flex items-center gap-2 font-mono">
                  <Phone className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                  <a href={`tel:${order.phone}`} className="underline hover:text-[#BE123C]">
                    {order.phone}
                  </a>
                </p>
              </div>

              <div className="rounded-lg bg-[#FFF5F7] border border-[#F3D5DC] p-3 text-xs flex justify-between items-center">
                <span>{PAYMENT_METHOD_META[order.paymentMethod].name}</span>
                <span className="font-mono tabular-nums font-bold text-[#BE123C]">
                  {order.paymentMethod === 'cod' && order.status !== 'delivered'
                    ? `সংগ্রহ: ${formatBDT(order.total)}`
                    : `মোট: ${formatBDT(order.total)}`}
                </span>
              </div>

              <div className="mt-auto pt-2 flex flex-wrap gap-2">
                {order.status !== 'out_for_delivery' && order.status !== 'delivered' && order.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => void handleStatusUpdate(order.id, 'out_for_delivery')}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#FFF1F2] text-[#BE123C] text-xs font-semibold hover:bg-[#FFE4E6]"
                  >
                    রওনা হয়েছি
                  </button>
                )}
                {order.status !== 'delivered' && order.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => void handleStatusUpdate(order.id, 'delivered')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-gradient-to-r from-[#16A34A] to-[#15803D] text-white text-xs font-semibold hover:brightness-105"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ডেলিভারি সম্পন্ন</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
