import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'store', label: 'দোকান' },
  { id: 'track', label: 'অর্ডার ট্র্যাক' },
  { id: 'admin', label: 'অ্যাডমিন' },
  { id: 'delivery', label: 'ডেলিভারি' },
];

export function Header({ activeView, onChangeView, cartCount, onOpenCart }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onChangeView(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#F3D5DC]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('store')}
          className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#BE123C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded"
          aria-label="হোম পেজে যান"
        >
          ★G E N&quot;Z TODAY★
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="প্রধান নেভিগেশন" className="hidden md:flex items-center gap-7 text-sm font-medium h-16">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative h-full inline-flex items-center whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded ${
                  isActive
                    ? 'text-[#BE123C] font-semibold'
                    : 'text-[#5A3E49] hover:text-[#BE123C]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="block absolute left-0 right-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#E11D48] to-[#EC4899]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2"
            aria-label={`শপিং ব্যাগ খুলুন, ${cartCount}টি পণ্য`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>ব্যাগ</span>
            <span className="font-mono tabular-nums text-xs bg-white/20 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#F3D5DC] text-[#1F1218] hover:bg-[#FFF1F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="মেনু টগল করুন"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileOpen && (
        <nav
          aria-label="মোবাইল নেভিগেশন"
          className="md:hidden border-t border-[#F3D5DC] bg-white px-4 py-3 grid grid-cols-2 gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-2.5 px-3 rounded-lg text-sm font-medium text-left transition-colors ${
                  isActive
                    ? 'bg-[#FFF1F2] text-[#BE123C] font-semibold'
                    : 'text-[#5A3E49] hover:bg-[#FFF5F7]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
