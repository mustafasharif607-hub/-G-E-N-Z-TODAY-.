import { useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type {
  CartItem,
  DeliveryZone,
  Order,
  PaymentMethod,
  Product,
  SmsLog,
} from '../types';
import {
  FREE_DELIVERY_THRESHOLD,
  PAYMENT_METHOD_META,
  calculateCartTotals,
  formatBDT,
  isValidBDPhone,
  isValidTrxId,
} from '../utils/commerce';
import { api } from '../utils/api';
import { SafeImage } from './SafeImage';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onOrderPlaced: (order: Order, smsLog: SmsLog) => void;
  onTrackNewOrder: (orderId: string, phone: string) => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = ['bkash', 'nagad', 'rocket', 'upay', 'card', 'cod'];

export function CartCheckoutDrawer({
  open,
  onClose,
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onOrderPlaced,
  onTrackNewOrder,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [zone, setZone] = useState<DeliveryZone>('dhaka');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [createdSms, setCreatedSms] = useState<SmsLog | null>(null);

  if (!open) return null;

  const totals = calculateCartTotals(cart, products, zone, appliedCoupon);
  const selectedPaymentMeta = PAYMENT_METHOD_META[paymentMethod];

  const handleClose = () => {
    setError('');
    if (step === 'success') setStep('cart');
    onClose();
  };

  const applyCoupon = () => {
    setError('');
    const test = calculateCartTotals(cart, products, zone, couponInput);
    if (test.couponApplied) {
      setAppliedCoupon(test.couponApplied);
    } else {
      setError('কুপন কোডটি সঠিক নয় বা ন্যূনতম অর্ডার পূরণ হয়নি (GENZ10 / WELCOME200)।');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (customerName.trim().length < 2) {
      setError('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।');
      return;
    }
    if (!isValidBDPhone(phone)) {
      setError('সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।');
      return;
    }
    if (address.trim().length < 8) {
      setError('সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।');
      return;
    }
    if (selectedPaymentMeta.requiresTrx && !isValidTrxId(trxId)) {
      setError(`${selectedPaymentMeta.name} এর সঠিক Transaction ID লিখুন।`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.placeOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        zone,
        note: note.trim() || undefined,
        items: cart,
        paymentMethod,
        trxId: selectedPaymentMeta.requiresTrx ? trxId.trim() : undefined,
        senderNumber: selectedPaymentMeta.requiresTrx ? senderNumber.trim() || undefined : undefined,
        couponCode: appliedCoupon || undefined,
      });

      setCreatedOrder(res.order);
      setCreatedSms(res.smsLog);
      onOrderPlaced(res.order, res.smsLog);
      setStep('success');
      setTrxId('');
      setSenderNumber('');
      setNote('');
      setAppliedCoupon('');
      setCouponInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার সম্পন্ন করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1218]/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="শপিং ব্যাগ ও চেকআউট"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col border-l border-[#F3D5DC] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#F3D5DC] flex items-center justify-between bg-[#FFFBFB]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F1218]">
              {step === 'cart'
                ? 'আপনার শপিং ব্যাগ'
                : step === 'checkout'
                  ? 'নিরাপদ চেকআউট ও পেমেন্ট'
                  : 'অর্ডার নিশ্চিত হয়েছে'}
            </h2>
            <p className="text-xs text-[#6B525C] tabular-nums">
              {step === 'success' && createdOrder
                ? `অর্ডার আইডি: ${createdOrder.id}`
                : `${totals.itemCount}টি পণ্য নির্বাচিত`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-[#6B525C] hover:bg-[#FFF1F2] hover:text-[#BE123C]"
            aria-label="ড্রয়ার বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === 'success' && createdOrder ? (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto mb-2" />
                <h3 className="text-lg font-bold text-[#14532D] mb-1">
                  ধন্যবাদ, {createdOrder.customerName}!
                </h3>
                <p className="text-sm text-[#166534]">
                  আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে।
                </p>
                <p className="font-mono tabular-nums text-base font-bold text-[#1F1218] mt-3">
                  অর্ডার আইডি: {createdOrder.id}
                </p>
                <p className="text-xs text-[#166534] mt-1 tabular-nums">
                  মোট বিল: {formatBDT(createdOrder.total)} · {PAYMENT_METHOD_META[createdOrder.paymentMethod].name}
                </p>
              </div>

              {createdSms && (
                <div className="rounded-xl border border-[#F3D5DC] bg-[#FFF5F7] p-4">
                  <p className="text-xs font-semibold text-[#9F1239] mb-1.5">
                    কনফার্মেশন SMS প্রিভিউ ({createdSms.phone})
                  </p>
                  <p className="text-xs text-[#1F1218] leading-relaxed">{createdSms.message}</p>
                  <p className="text-[11px] text-[#6B525C] mt-2">
                    অবস্থা: {createdSms.status === 'sent' ? 'SMS পাঠানো হয়েছে' : 'সার্ভারে কিউড (SMS API কী যুক্ত করলে সরাসরি যাবে)'}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onTrackNewOrder(createdOrder.id, createdOrder.phone);
                    handleClose();
                  }}
                  className="w-full py-3 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105"
                >
                  অর্ডার ট্র্যাক করুন
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-3 rounded-lg border border-[#F3D5DC] text-[#1F1218] text-sm font-semibold hover:bg-[#FFF1F2]"
                >
                  কেনাকাটা চালিয়ে যান
                </button>
              </div>
            </div>
          ) : step === 'cart' ? (
            cart.length === 0 ? (
              <div className="py-16 text-center">
                <ShoppingBag className="w-10 h-10 text-[#F3C6D0] mx-auto mb-3" />
                <p className="text-base font-semibold text-[#1F1218] mb-1">আপনার ব্যাগটি খালি</p>
                <p className="text-sm text-[#6B525C] mb-5">পছন্দের পণ্য ব্যাগে যোগ করে অর্ডার করুন।</p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 rounded-lg bg-[#FFF1F2] text-[#BE123C] text-sm font-semibold hover:bg-[#FFE4E6]"
                >
                  পণ্য দেখুন
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Free delivery progress */}
                <div className="rounded-lg bg-[#FFF1F2] border border-[#F3D5DC] p-3 text-xs text-[#9F1239]">
                  {totals.freeDeliveryRemaining === 0
                    ? 'অভিনন্দন! আপনার অর্ডারে সারাদেশে ফ্রি ডেলিভারি প্রযোজ্য।'
                    : `আরও ${formatBDT(totals.freeDeliveryRemaining)} টাকার পণ্য যোগ করলে ফ্রি ডেলিভারি (${formatBDT(FREE_DELIVERY_THRESHOLD)}+) পাবেন।`}
                </div>

                {/* Items */}
                <div className="divide-y divide-[#FCE7EC]">
                  {cart.map((item) => {
                    const product = products.find((p) => p.id === item.productId);
                    if (!product) return null;
                    return (
                      <div key={`${item.productId}-${item.variant}`} className="py-3.5 flex gap-3.5">
                        <SafeImage
                          src={product.image}
                          alt={product.name}
                          className="w-20 h-20 rounded-lg object-cover border border-[#F3D5DC] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1F1218] leading-snug line-clamp-2">
                              {product.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.variant)}
                              className="p-1 text-[#9A7B86] hover:text-[#DC2626]"
                              aria-label={`${product.name} বাদ দিন`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-[#6B525C] mt-0.5">{item.variant}</p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#F3D5DC] rounded-md bg-[#FFFBFB]">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.productId, item.variant, -1)}
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#FFF1F2]"
                                aria-label="কমান"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono tabular-nums w-7 text-center text-xs font-semibold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.productId, item.variant, 1)}
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#FFF1F2]"
                                aria-label="বাড়ান"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="font-mono tabular-nums text-sm font-semibold text-[#BE123C]">
                              {formatBDT(product.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Coupon */}
                <div className="flex gap-2">
                  <label htmlFor="coupon-code" className="sr-only">
                    কুপন কোড
                  </label>
                  <input
                    id="coupon-code"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="কুপন কোড (যেমন: GENZ10)"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
                  />
                  <button
                    type="button"
                    onClick={applyCoupon}
                    className="px-4 py-2 rounded-lg bg-[#FFF1F2] text-[#BE123C] text-sm font-semibold hover:bg-[#FFE4E6]"
                  >
                    প্রয়োগ
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-[#15803D] font-medium">
                    কুপন {appliedCoupon} প্রয়োগ হয়েছে (-{formatBDT(totals.discount)})
                  </p>
                )}
                {error && <p className="text-xs text-[#DC2626] font-medium">{error}</p>}
              </div>
            )
          ) : (
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#1F1218]">১. ডেলিভারির তথ্য</p>
                <div>
                  <label htmlFor="co-name" className="block text-xs font-medium text-[#5A3E49] mb-1">
                    আপনার পূর্ণ নাম *
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="যেমন: সাদিয়া আফরিন"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#F3D5DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label htmlFor="co-phone" className="block text-xs font-medium text-[#5A3E49] mb-1">
                    মোবাইল নম্বর (SMS আপডেটের জন্য) *
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01712345678"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#F3D5DC] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setZone('dhaka')}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      zone === 'dhaka'
                        ? 'bg-[#FFF1F2] border-[#E11D48] text-[#BE123C]'
                        : 'bg-white border-[#F3D5DC] text-[#5A3E49]'
                    }`}
                  >
                    ঢাকার ভেতরে (৳70)
                  </button>
                  <button
                    type="button"
                    onClick={() => setZone('outside_dhaka')}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      zone === 'outside_dhaka'
                        ? 'bg-[#FFF1F2] border-[#E11D48] text-[#BE123C]'
                        : 'bg-white border-[#F3D5DC] text-[#5A3E49]'
                    }`}
                  >
                    ঢাকার বাইরে (৳130)
                  </button>
                </div>
                <div>
                  <label htmlFor="co-address" className="block text-xs font-medium text-[#5A3E49] mb-1">
                    সম্পূর্ণ ঠিকানা *
                  </label>
                  <textarea
                    id="co-address"
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="বাসা নম্বর, রোড, এলাকা, থানা ও জেলা"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#F3D5DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label htmlFor="co-note" className="block text-xs font-medium text-[#5A3E49] mb-1">
                    অতিরিক্ত নির্দেশনা (ঐচ্ছিক)
                  </label>
                  <input
                    id="co-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="যেমন: সন্ধ্যার পর কল করবেন"
                    className="w-full px-3 py-2 rounded-lg border border-[#F3D5DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
                  />
                </div>
              </div>

              {/* Colorful Payment Gateway Selection */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#1F1218]">২. পেমেন্ট মেথড নির্বাচন করুন</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYMENT_OPTIONS.map((method) => {
                    const meta = PAYMENT_METHOD_META[method];
                    const selected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method);
                          setError('');
                        }}
                        className={`flex flex-col text-left rounded-xl overflow-hidden border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                          selected
                            ? `${meta.softBgClass} ${meta.borderClass} ring-2 ring-[#E11D48]/40`
                            : 'bg-white border-[#F3D5DC] hover:bg-[#FFFBFB]'
                        }`}
                      >
                        <div className="p-3">
                          <p className="text-sm font-bold text-[#1F1218]">{meta.shortName}</p>
                          <p className="text-[11px] text-[#6B525C] line-clamp-1">{meta.subtitle}</p>
                        </div>
                        <div
                          className={`bg-gradient-to-r ${meta.gradientClass} px-3 py-1.5 text-[10px] font-semibold text-white`}
                        >
                          {selected ? 'নির্বাচিত ✓' : meta.badgeText}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Payment details box */}
                <div className={`rounded-xl border p-3.5 text-xs ${selectedPaymentMeta.softBgClass} ${selectedPaymentMeta.borderClass}`}>
                  <p className="font-semibold text-[#1F1218] mb-1">{selectedPaymentMeta.name}</p>
                  <p className="text-[#4B3640] leading-relaxed">{selectedPaymentMeta.instruction}</p>
                  {selectedPaymentMeta.merchantNumber && (
                    <p className="font-mono font-semibold text-[#1F1218] mt-1.5">
                      মার্চেন্ট নম্বর: {selectedPaymentMeta.merchantNumber}
                    </p>
                  )}

                  {selectedPaymentMeta.requiresTrx && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="co-trx" className="block text-[11px] font-semibold text-[#1F1218] mb-1">
                          Transaction ID *
                        </label>
                        <input
                          id="co-trx"
                          type="text"
                          required
                          value={trxId}
                          onChange={(e) => setTrxId(e.target.value)}
                          placeholder="যেমন: BK9X27L44"
                          className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E5C6CE] text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                        />
                      </div>
                      <div>
                        <label htmlFor="co-sender" className="block text-[11px] font-semibold text-[#1F1218] mb-1">
                          প্রেরক নম্বর (ঐচ্ছিক)
                        </label>
                        <input
                          id="co-sender"
                          type="tel"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E5C6CE] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Footer totals & CTA */}
        {step !== 'success' && cart.length > 0 && (
          <div className="px-5 py-4 border-t border-[#F3D5DC] bg-[#FFFBFB] space-y-3">
            <div className="space-y-1 text-xs text-[#5A3E49] tabular-nums">
              <div className="flex justify-between">
                <span>সাবটোটাল</span>
                <span className="font-mono font-medium">{formatBDT(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <span>কুপন ছাড় ({totals.couponApplied})</span>
                  <span className="font-mono font-medium">-{formatBDT(totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>ডেলিভারি চার্জ ({zone === 'dhaka' ? 'ঢাকা' : 'বাইরে'})</span>
                <span className="font-mono font-medium">
                  {totals.deliveryFee === 0 ? 'ফ্রি' : formatBDT(totals.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#1F1218] pt-1.5 border-t border-[#FCE7EC]">
                <span>সর্বমোট</span>
                <span className="font-mono text-[#BE123C]">{formatBDT(totals.total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('checkout');
                }}
                className="w-full py-3 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 active:scale-[0.98] transition-all"
              >
                চেকআউট করুন · {formatBDT(totals.total)}
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('cart');
                  }}
                  className="px-4 py-3 rounded-lg border border-[#F3D5DC] bg-white text-sm font-semibold text-[#5A3E49] hover:bg-[#FFF1F2]"
                >
                  পিছনে
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
                >
                  {submitting ? 'অর্ডার হচ্ছে...' : `অর্ডার নিশ্চিত করুন · ${formatBDT(totals.total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
