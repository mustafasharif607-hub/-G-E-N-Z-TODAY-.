import { useMemo, useState } from 'react';
import { Bell, CreditCard, Search, ShieldCheck, Truck, MessageCircle } from 'lucide-react';
import type { AppNotification, PaymentMethod, Product, ProductCategory } from '../types';
import {
  CATEGORY_LABELS,
  PAYMENT_METHOD_META,
  formatBDT,
} from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface StorefrontViewProps {
  products: Product[];
  notifications: AppNotification[];
  loading: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenTrack: () => void;
  onOpenChat: () => void;
}

const CATEGORIES: Array<ProductCategory | 'all'> = [
  'all',
  'electronics',
  'mens',
  'womens',
  'cosmetics',
  'combo',
];

const PAYMENT_ORDER: PaymentMethod[] = ['bkash', 'nagad', 'rocket', 'upay', 'card', 'cod'];

export function StorefrontView({
  products,
  notifications,
  loading,
  onSelectProduct,
  onQuickAdd,
  onOpenTrack,
  onOpenChat,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        CATEGORY_LABELS[p.category].toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const scrollToCatalog = () => {
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="w-full">
      {/* Slim announcement bar */}
      <div className="bg-gradient-to-r from-[#BE123C] via-[#E11D48] to-[#DB2777] text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4 text-xs font-medium">
          <p className="truncate">
            ২০২৭ কালেকশন লাইভ · ৳৩,৫০০+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি · কুপন GENZ10 এ ১০% ছাড়
          </p>
          <button
            type="button"
            onClick={() => setShowNotifs((v) => !v)}
            className="inline-flex items-center gap-1.5 text-white/95 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1"
            aria-expanded={showNotifs}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>আপডেট ({notifications.length})</span>
          </button>
        </div>
      </div>

      {/* Expandable push notification panel */}
      {showNotifs && (
        <div className="bg-[#FFF1F2] border-b border-[#F3D5DC]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#9F1239]">সাম্প্রতিক পুশ নোটিফিকেশন</h2>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                className="text-xs font-medium text-[#6B525C] hover:text-[#BE123C]"
              >
                বন্ধ করুন
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#6B525C]">কোনো নতুন নোটিফিকেশন নেই।</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {notifications.slice(0, 6).map((n) => (
                  <div
                    key={n.id}
                    className="bg-white border border-[#F3D5DC] rounded-lg p-3 text-sm"
                  >
                    <p className="font-semibold text-[#1F1218] mb-0.5">{n.title}</p>
                    <p className="text-xs text-[#6B525C] leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hero Split Section */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-12 sm:pb-14">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#E11D48] tracking-wide mb-3">
              ইলেকট্রনিক্স · ছেলে ও মেয়েদের ফ্যাশন · কসমেটিক্স
            </p>
            <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold leading-[1.15] text-[#1F1218] mb-4">
              তরুণ প্রজন্মের আধুনিক শপিং ডেস্টিনেশন
            </h1>
            <p className="text-[15px] sm:text-base text-[#5A3E49] leading-relaxed max-w-[46ch] mb-7">
              প্রিমিয়াম অডিও গ্যাজেট, স্ট্রিটওয়্যার ও এলিগেন্ট ফ্যাশন এবং অরিজিনাল কসমেটিক্স—বিকাশ, নগদ, রকেট, উপায় ও ক্যাশ অন ডেলিভারিতে নিশ্চিত হোম ডেলিভারি।
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2"
              >
                কালেকশন দেখুন
              </button>
              <button
                type="button"
                onClick={onOpenTrack}
                className="px-5 py-3 rounded-lg bg-white border border-[#F3D5DC] text-[#1F1218] text-sm font-semibold hover:bg-[#FFF1F2] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              >
                অর্ডার ট্র্যাক করুন
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[390px] rounded-2xl overflow-hidden border border-[#F3D5DC] bg-[#FFF1F2]">
              <SafeImage
                src="/src/assets/images/hero_genz_banner_1798338771069.jpg"
                alt="G E N Z TODAY প্রিমিয়াম ইলেকট্রনিক্স, ফ্যাশন এবং কসমেটিক্স কালেকশন"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F1218]/85 via-[#1F1218]/35 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-wrap items-end justify-between gap-3 text-white">
                <div>
                  <p className="text-xs text-white/85 mb-0.5">ফ্ল্যাগশিপ এডিশন ২০২৭</p>
                  <p className="font-display text-lg sm:text-xl font-bold">
                    স্টাইল, টেক ও বিউটি এক ছাদের নিচে
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/95 text-[#BE123C] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>AI ও লাইভ সাপোর্ট</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width trust strip below hero split */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-[#F3D5DC]">
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#1F1218]">স্বয়ংক্রিয় ট্র্যাকিং</p>
              <p className="text-xs text-[#6B525C]">অর্ডার থেকে ডেলিভারি লাইভ আপডেট</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#1F1218]">৬টি পেমেন্ট মাধ্যম</p>
              <p className="text-xs text-[#6B525C]">বিকাশ, নগদ, রকেট, উপায়, কার্ড ও COD</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#1F1218]">সুরক্ষিত চেকআউট</p>
              <p className="text-xs text-[#6B525C]">কনফার্মেশন SMS ও নিরাপদ ডাটা</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-[#E11D48] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#1F1218]">তাৎক্ষণিক সহায়তা</p>
              <p className="text-xs text-[#6B525C]">AI কাস্টমার সার্ভিস ও সরাসরি চ্যাট</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Product Catalog */}
      <section
        id="catalog-section"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1218]">
              জনপ্রিয় কালেকশন
            </h2>
            <p className="text-sm text-[#6B525C] mt-1">
              সবগুলো পণ্য সরাসরি স্টক যাচাইকৃত · মোট {filteredProducts.length}টি পণ্য
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#8B6A76] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="store-search" className="sr-only">
              পণ্য খুঁজুন
            </label>
            <input
              id="store-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="পণ্য বা ক্যাটাগরি খুঁজুন..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white border border-[#F3D5DC] text-sm text-[#1F1218] placeholder:text-[#9A7B86] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="পণ্যের ক্যাটাগরি"
          className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-7"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  active
                    ? 'bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white'
                    : 'bg-white border border-[#F3D5DC] text-[#5A3E49] hover:bg-[#FFF1F2] hover:text-[#BE123C]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-[#F3D5DC] bg-white overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#FFF1F2]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-20 bg-[#FFE4E6] rounded" />
                  <div className="h-5 w-3/4 bg-[#FFE4E6] rounded" />
                  <div className="h-4 w-24 bg-[#FFE4E6] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-[#F3D5DC] bg-white p-10 text-center">
            <p className="text-base font-semibold text-[#1F1218] mb-1">কোনো পণ্য পাওয়া যায়নি</p>
            <p className="text-sm text-[#6B525C] mb-4">
              অন্য ক্যাটাগরি নির্বাচন করুন বা সার্চ লেখাটি পরিবর্তন করুন।
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg bg-[#FFF1F2] text-[#BE123C] text-sm font-semibold hover:bg-[#FFE4E6]"
            >
              সব পণ্য দেখুন
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col rounded-xl bg-white border border-[#F3D5DC] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(190,18,60,0.22)]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF5F7] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E11D48]"
                    aria-label={`${product.name} এর বিস্তারিত দেখুন`}
                  >
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B525C] mb-1.5">
                      <span className="truncate">{CATEGORY_LABELS[product.category]}</span>
                      <span className={`shrink-0 ${product.stock <= 5 ? 'text-[#BE123C] font-semibold' : ''}`}>
                        {outOfStock
                          ? 'স্টক শেষ'
                          : product.stock <= 5
                            ? `মাত্র ${product.stock}টি বাকি`
                            : product.tag || 'স্টকে আছে'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded"
                    >
                      <h3 className="text-base font-semibold text-[#1F1218] leading-snug group-hover:text-[#BE123C] transition-colors line-clamp-2 min-h-[2.75rem]">
                        {product.name}
                      </h3>
                    </button>

                    <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#FCE7EC]">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono tabular-nums text-base font-semibold text-[#BE123C]">
                          {formatBDT(product.price)}
                        </span>
                        {product.compareAtPrice && product.compareAtPrice > product.price && (
                          <span className="font-mono tabular-nums text-xs text-[#9A7B86] line-through">
                            {formatBDT(product.compareAtPrice)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onQuickAdd(product)}
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed bg-[#FFF1F2] text-[#BE123C] hover:bg-gradient-to-r hover:from-[#DC2626] hover:to-[#E11D48] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                      >
                        {outOfStock ? 'স্টক নেই' : 'ব্যাগে যোগ'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Colorful Payment Gateway Showcase Section */}
      <section className="bg-[#FFF1F2]/70 border-y border-[#F3D5DC] py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F1218]">
                নিরাপদ পেমেন্ট গেটওয়ে অপশনসমূহ
              </h2>
              <p className="text-sm text-[#6B525C] mt-1">
                আপনার সুবিধামতো যেকোনো মাধ্যমে সহজে ও নিশ্চিন্তে পেমেন্ট করুন
              </p>
            </div>
            <span className="text-xs font-medium text-[#9F1239]">
              অর্ডার কনফার্মেশনের সাথে সাথে স্বয়ংক্রিয় SMS পাঠানো হয়
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {PAYMENT_ORDER.map((method) => {
              const meta = PAYMENT_METHOD_META[method];
              return (
                <div
                  key={method}
                  className="flex flex-col rounded-xl overflow-hidden bg-white border border-[#F3D5DC] shadow-[0_6px_18px_-12px_rgba(31,18,24,0.12)]"
                >
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <p className="font-display text-sm font-bold text-[#1F1218]">
                      {meta.shortName}
                    </p>
                    <p className="text-xs text-[#6B525C] mt-1 leading-snug">
                      {meta.subtitle}
                    </p>
                  </div>
                  {/* Signature colorful bottom band as requested */}
                  <div
                    className={`bg-gradient-to-r ${meta.gradientClass} px-3.5 py-2 text-[11px] font-semibold text-white tracking-wide`}
                  >
                    {meta.badgeText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
