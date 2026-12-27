import { useEffect, useState, type FormEvent } from 'react';
import { Check, Package, Search, Truck, MessageCircle } from 'lucide-react';
import type { Order } from '../types';
import {
  ORDER_STATUS_LABELS,
  ORDER_TIMELINE_STEPS,
  PAYMENT_METHOD_META,
  formatBDT,
} from '../utils/commerce';
import { api } from '../utils/api';

interface OrderTrackingViewProps {
  initialOrderId?: string;
  initialPhone?: string;
  onOpenChat: () => void;
}

export function OrderTrackingView({
  initialOrderId = '',
  initialPhone = '',
  onOpenChat,
}: OrderTrackingViewProps) {
  const [orderId, setOrderId] = useState(initialOrderId);
  const [phone, setPhone] = useState(initialPhone);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runLookup = async (idToFind: string, phoneToMatch: string) => {
    setError('');
    if (!idToFind.trim() || phoneToMatch.replace(/\D/g, '').length < 4) {
      setError('অর্ডার আইডি এবং মোবাইল নম্বর (বা শেষ ৪ ডিজিট) লিখুন।');
      return;
    }
    setLoading(true);
    try {
      const found = await api.trackOrder(idToFind, phoneToMatch);
      setOrder(found);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'অর্ডার পাওয়া যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId && initialPhone) {
      setOrderId(initialOrderId);
      setPhone(initialPhone);
      void runLookup(initialOrderId, initialPhone);
    }
  }, [initialOrderId, initialPhone]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(orderId, phone);
  };

  const activeStepIndex = order ? ORDER_TIMELINE_STEPS.indexOf(order.status) : -1;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1218]">
          স্বয়ংক্রিয় অর্ডার ট্র্যাকিং
        </h1>
        <p className="text-sm text-[#6B525C] mt-1.5">
          আপনার অর্ডার আইডি ও মোবাইল নম্বর দিয়ে পার্সেলের লাইভ অবস্থান জানুন।
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-[#F3D5DC] p-5 sm:p-6 grid sm:grid-cols-12 gap-3.5 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="track-id" className="block text-xs font-semibold text-[#5A3E49] mb-1.5">
            অর্ডার আইডি
          </label>
          <input
            id="track-id"
            type="text"
            required
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="যেমন: GZ-2027-1042"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="track-phone" className="block text-xs font-semibold text-[#5A3E49] mb-1.5">
            মোবাইল নম্বর (বা শেষ ৪ ডিজিট)
          </label>
          <input
            id="track-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01819000224 বা 0224"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'খোঁজা হচ্ছে...' : 'ট্র্যাক করুন'}</span>
          </button>
        </div>

        <div className="sm:col-span-12 flex flex-wrap items-center gap-2 pt-1 text-xs text-[#6B525C]">
          <span>নমুনা টেস্ট করুন:</span>
          <button
            type="button"
            onClick={() => {
              setOrderId('GZ-2027-1042');
              setPhone('01819000224');
              void runLookup('GZ-2027-1042', '01819000224');
            }}
            className="underline decoration-[#F3C6D0] hover:text-[#BE123C] font-mono"
          >
            GZ-2027-1042 (পথে আছে)
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              setOrderId('GZ-2027-1041');
              setPhone('01715000112');
              void runLookup('GZ-2027-1041', '01715000112');
            }}
            className="underline decoration-[#F3C6D0] hover:text-[#BE123C] font-mono"
          >
            GZ-2027-1041 (ডেলিভারি সম্পন্ন)
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Result */}
      {order && (
        <div className="mt-8 space-y-6">
          <div className="rounded-2xl bg-white border border-[#F3D5DC] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#FCE7EC]">
              <div>
                <p className="font-mono text-xs text-[#6B525C]">অর্ডার আইডি: {order.id}</p>
                <h2 className="font-display text-xl font-bold text-[#1F1218] mt-0.5">
                  {ORDER_STATUS_LABELS[order.status]}
                </h2>
                <p className="text-xs text-[#6B525C] mt-1">
                  গ্রাহক: {order.customerName} · {order.address}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-mono tabular-nums text-xl font-bold text-[#BE123C]">
                  {formatBDT(order.total)}
                </p>
                <p className="text-xs text-[#5A3E49] mt-0.5">
                  {PAYMENT_METHOD_META[order.paymentMethod].name} ·{' '}
                  {order.paymentStatus === 'paid'
                    ? 'পরিশোধিত'
                    : order.paymentStatus === 'cod_due'
                      ? 'ক্যাশ অন ডেলিভারি'
                      : 'যাচাই চলছে'}
                </p>
              </div>
            </div>

            {/* Automated Timeline */}
            {order.status !== 'cancelled' && (
              <div className="py-6 overflow-x-auto">
                <div className="grid grid-cols-6 min-w-[540px] gap-2">
                  {ORDER_TIMELINE_STEPS.map((st, idx) => {
                    const completed = activeStepIndex >= idx;
                    const current = activeStepIndex === idx;
                    return (
                      <div key={st} className="flex flex-col items-center text-center">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center mb-2 text-xs font-semibold transition-colors ${
                            current
                              ? 'bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white ring-4 ring-[#FFE4E6]'
                              : completed
                                ? 'bg-[#BE123C] text-white'
                                : 'bg-[#FFF1F2] text-[#A27F8C] border border-[#F3D5DC]'
                          }`}
                        >
                          {completed ? <Check className="w-4 h-4" /> : idx + 1}
                        </div>
                        <p
                          className={`text-[11px] leading-snug ${
                            completed ? 'text-[#1F1218] font-semibold' : 'text-[#9A7B86]'
                          }`}
                        >
                          {ORDER_STATUS_LABELS[st]}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Assigned rider & actions */}
            <div className="pt-4 border-t border-[#FCE7EC] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-[#E11D48]" />
                <div className="text-xs">
                  <p className="font-semibold text-[#1F1218]">
                    {order.assignedRiderName
                      ? `ডেলিভারি পার্টনার: ${order.assignedRiderName}`
                      : 'রাইডার নির্ধারণ করা হচ্ছে'}
                  </p>
                  <p className="text-[#6B525C]">
                    এলাকা: {order.zone === 'dhaka' ? 'ঢাকা মেট্রো' : 'ঢাকার বাইরে'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFF1F2] text-[#BE123C] text-xs font-semibold hover:bg-[#FFE4E6]"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>সমস্যা হলে চ্যাট করুন</span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Items */}
            <div className="rounded-2xl bg-white border border-[#F3D5DC] p-5">
              <h3 className="text-sm font-bold text-[#1F1218] flex items-center gap-2 mb-3">
                <Package className="w-4 h-4 text-[#E11D48]" />
                <span>অর্ডারকৃত পণ্যসমূহ</span>
              </h3>
              <ul className="divide-y divide-[#FCE7EC] text-sm">
                {order.items.map((item, i) => (
                  <li key={`${item.productId}-${i}`} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <p className="font-medium text-[#1F1218]">{item.name}</p>
                      <p className="text-xs text-[#6B525C]">
                        {item.variant} · পরিমাণ {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-[#BE123C] shrink-0">
                      {formatBDT(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Activity Log */}
            <div className="rounded-2xl bg-white border border-[#F3D5DC] p-5">
              <h3 className="text-sm font-bold text-[#1F1218] mb-3">সর্বশেষ আপডেট লগ</h3>
              <ol className="space-y-3 text-xs">
                {[...order.events].reverse().map((ev, i) => (
                  <li key={`${ev.timestamp}-${i}`} className="flex items-start justify-between gap-3 border-b border-[#FCE7EC] pb-2.5 last:border-b-0 last:pb-0">
                    <div>
                      <p className="font-semibold text-[#1F1218]">{ev.label}</p>
                      <p className="text-[#6B525C] mt-0.5">{ev.note}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#8B6A76] shrink-0">
                      {new Date(ev.timestamp).toLocaleDateString('bn-BD')}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
