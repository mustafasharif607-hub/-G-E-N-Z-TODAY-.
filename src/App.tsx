import { useCallback, useEffect, useState } from 'react';
import type {
  AppNotification,
  AppView,
  AuthSession,
  BootstrapStatus,
  CartItem,
  Order,
  Product,
  SmsLog,
} from './types';
import { api } from './utils/api';
import { Header } from './components/Header';
import { StorefrontView } from './components/StorefrontView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OrderTrackingView } from './components/OrderTrackingView';
import { AdminPanelView } from './components/AdminPanelView';
import { DeliveryPanelView } from './components/DeliveryPanelView';
import { ChatWidget } from './components/ChatWidget';

const CART_STORAGE_KEY = 'genz_today_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('store');
  const [products, setProducts] = useState<Product[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [bootstrap, setBootstrap] = useState<BootstrapStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [trackTarget, setTrackTarget] = useState<{ id: string; phone: string }>({
    id: '',
    phone: '',
  });
  // Security: Auth token lives strictly in React memory (never persisted in localStorage)
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [toast, setToast] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const refreshStoreData = useCallback(async () => {
    try {
      const [prods, notifs, status] = await Promise.all([
        api.getProducts(),
        api.getNotifications(),
        api.getBootstrapStatus(),
      ]);
      setProducts(prods);
      setNotifications(notifs);
      setBootstrap(status);
    } catch {
      // Keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStoreData();
  }, [refreshStoreData]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const handleAddToCart = (product: Product, variant?: string, quantity = 1) => {
    if (product.stock <= 0) return;
    const chosenVariant = variant || product.variants[0] || 'Standard';
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variant === chosenVariant
      );
      if (idx === -1) {
        return [
          ...prev,
          { productId: product.id, variant: chosenVariant, quantity: Math.min(quantity, product.stock) },
        ];
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        quantity: Math.min(product.stock, next[idx].quantity + quantity),
      };
      return next;
    });
    showToast(`"${product.name}" ব্যাগে যোগ হয়েছে।`);
  };

  const handleUpdateQty = (productId: string, variant: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    const maxStock = product?.stock ?? 10;
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: Math.min(maxStock, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant))
    );
  };

  const handleOrderPlaced = (order: Order, _smsLog: SmsLog) => {
    setCart([]);
    void refreshStoreData();
    showToast(`অর্ডার ${order.id} নিশ্চিত হয়েছে ও SMS কিউ করা হয়েছে।`);
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBFB] text-[#1F1218]">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'store' && (
          <StorefrontView
            products={products}
            notifications={notifications}
            loading={loading}
            onSelectProduct={setSelectedProduct}
            onQuickAdd={(p) => handleAddToCart(p)}
            onOpenTrack={() => setActiveView('track')}
            onOpenChat={() => setChatOpen(true)}
          />
        )}

        {activeView === 'track' && (
          <OrderTrackingView
            initialOrderId={trackTarget.id}
            initialPhone={trackTarget.phone}
            onOpenChat={() => setChatOpen(true)}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            bootstrap={bootstrap}
            session={authSession}
            onAuthChange={setAuthSession}
            onBootstrapRefresh={() => void refreshStoreData()}
            onStoreDataChanged={() => void refreshStoreData()}
          />
        )}

        {activeView === 'delivery' && (
          <DeliveryPanelView
            bootstrap={bootstrap}
            session={authSession}
            onAuthChange={setAuthSession}
            onStoreDataChanged={() => void refreshStoreData()}
          />
        )}
      </main>

      <footer className="bg-white border-t border-[#F3D5DC] pt-8 pb-20 sm:pb-8 mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 sm:pr-44 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B525C]">
          <div>
            <p className="font-display font-bold text-[#BE123C] text-sm">
              ★G E N&quot;Z TODAY★
            </p>
            <p className="mt-0.5">
              © ২০২৭ G E N&quot;Z TODAY · ইলেকট্রনিক্স, ফ্যাশন ও কসমেটিক্স
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('store')}
              className="hover:text-[#BE123C]"
            >
              দোকান
            </button>
            <button
              type="button"
              onClick={() => setActiveView('track')}
              className="hover:text-[#BE123C]"
            >
              অর্ডার ট্র্যাক
            </button>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className="hover:text-[#BE123C]"
            >
              অ্যাডমিন প্যানেল
            </button>
            <button
              type="button"
              onClick={() => setActiveView('delivery')}
              className="hover:text-[#BE123C]"
            >
              ডেলিভারি প্যানেল
            </button>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderPlaced={handleOrderPlaced}
        onTrackNewOrder={(id, phone) => {
          setTrackTarget({ id, phone });
          setActiveView('track');
        }}
      />

      <ChatWidget open={chatOpen} onToggle={setChatOpen} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#1F1218] text-white text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
