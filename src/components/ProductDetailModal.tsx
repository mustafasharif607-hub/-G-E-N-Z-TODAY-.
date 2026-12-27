import { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { Product } from '../types';
import { CATEGORY_LABELS, formatBDT } from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || 'Standard');
      setQuantity(1);
    }
  }, [product]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1218]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden border border-[#F3D5DC] shadow-2xl grid md:grid-cols-12 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:col-span-6 bg-[#FFF5F7] relative min-h-[240px]">
          <SafeImage
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="md:col-span-6 p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-2">
            <p className="text-xs font-medium text-[#6B525C]">
              {CATEGORY_LABELS[product.category]} · SKU {product.sku}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B525C] hover:bg-[#FFF1F2] hover:text-[#BE123C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 id="pdp-title" className="font-display text-xl sm:text-2xl font-bold text-[#1F1218] mb-2">
            {product.name}
          </h2>

          <div className="flex items-baseline gap-2.5 mb-4">
            <span className="font-mono tabular-nums text-2xl font-semibold text-[#BE123C]">
              {formatBDT(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="font-mono tabular-nums text-sm text-[#9A7B86] line-through">
                {formatBDT(product.compareAtPrice)}
              </span>
            )}
          </div>

          <p className="text-sm text-[#5A3E49] leading-relaxed mb-5">{product.description}</p>

          {product.specs && product.specs.length > 0 && (
            <ul className="grid grid-cols-2 gap-2 mb-5 text-xs text-[#5A3E49]">
              {product.specs.map((spec) => (
                <li key={spec} className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Variant Selector */}
          <div className="mb-5">
            <p className="text-xs font-semibold text-[#1F1218] mb-2">সাইজ / ভ্যারিয়েন্ট</p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => {
                const active = selectedVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#BE123C] text-white border-[#BE123C]'
                        : 'bg-white text-[#5A3E49] border-[#F3D5DC] hover:bg-[#FFF1F2]'
                    }`}
                  >
                    {variant}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Stock */}
          <div className="mt-auto pt-4 border-t border-[#FCE7EC] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 border border-[#F3D5DC] rounded-lg p-1 bg-[#FFFBFB]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 inline-flex items-center justify-center rounded hover:bg-[#FFF1F2] text-[#1F1218]"
                aria-label="পরিমাণ কমান"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums w-8 text-center text-sm font-semibold">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="w-8 h-8 inline-flex items-center justify-center rounded hover:bg-[#FFF1F2] text-[#1F1218]"
                aria-label="পরিমাণ বাড়ান"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, selectedVariant || product.variants[0] || 'Standard', quantity);
                onClose();
              }}
              className="flex-1 min-w-[160px] py-3 px-5 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-sm font-semibold hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-45"
            >
              {outOfStock ? 'স্টক নেই' : `ব্যাগে যোগ করুন · ${formatBDT(product.price * quantity)}`}
            </button>
          </div>
          <p className="text-[11px] text-[#6B525C] mt-2 text-right tabular-nums">
            মজুত আছে: {product.stock}টি
          </p>
        </div>
      </div>
    </div>
  );
}
