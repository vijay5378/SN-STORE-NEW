'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product } from '@/lib/types';

const CART_STORAGE_KEY = 'sn_store_cart_v1';
const WISHLIST_STORAGE_KEY = 'sn_store_wishlist_v1';
const DEMO_CLEANUP_KEY = 'sn_store_demo_cleanup_v2';
const PRESERVED_PRODUCT_KEYS = new Set([
  CART_STORAGE_KEY,
  WISHLIST_STORAGE_KEY,
  'sn_store_recently_viewed_v1',
]);
const REMOVED_DEMO_MARKERS = new Set([
  'minimal-gold-pendant-necklace',
  'layered-heart-gold-necklace',
  'quilted-lavender-vanity-pouch',
  'mulberry-silk-scrunchie-duo',
  'pearl-accent-blush-claw-clip',
  'moonlit-shrine-collector-anime-statue',
  'moonlit-shrine-collector-figurine',
  'sakura-spirit-chibi-anime-statue',
  'sakura-spirit-chibi-figure',
  'crescent-moon-ambient-desk-lamp',
  'warm-tulip-night-table-lamp',
  'soft-lavender-aesthetic-sipper',
  'pastel-blush-insulated-bottle',
  'celestial-katana-enamel-keychain',
  'kawaii-chibi-acrylic-anime-keychain',
  'single-stem-crochet-rose-keepsake',
  'everlasting-pastel-crochet-tulip-bouquet',
  'mini-crochet-cloud-tulip-charm',
  'handmade-crochet-strawberry-bunny-keychain',
  'little-joys-undated-aesthetic-planner',
  'linen-hardcover-gratitude-memory-journal',
  'cozy-cream-bear-desk-plushie',
  'velvet-blush-plush-bunny-companion',
  'pearl-handle-mini-crochet-sling-bag',
  'woven-lavender-crochet-tote-bag',
  'ruffled-lavender-crochet-scrunchie',
  'daisy-crochet-hair-clips-pair',
  'anime-aesthetic-curation-hamper',
  'engraved-keepsake-locket',
  'golden-hoop-earrings',
  'pearl-stud-earrings',
  'korean-flower-earrings',
  'rose-gold-bracelet',
  'charm-bracelet',
  'pearl-beaded-bracelet',
  'pearl-drop-necklace',
  'heart-layered-necklace',
  'sakura-enamel-pin-charm-set',
  'mini-desk-buddy-figurine',
  'pastel-acrylic-character-standee',
  'embroidered-character-mini-pouch',
]);

function isRemovedDemoProductItem(item: unknown): boolean {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Record<string, unknown>;
  const slug = typeof obj.slug === 'string' ? obj.slug.trim().toLowerCase() : '';
  const nestedProd = obj.product && typeof obj.product === 'object' ? (obj.product as Record<string, unknown>) : null;
  const nestedSlug = nestedProd && typeof nestedProd.slug === 'string' ? nestedProd.slug.trim().toLowerCase() : '';
  return (slug !== '' && REMOVED_DEMO_MARKERS.has(slug)) || (nestedSlug !== '' && REMOVED_DEMO_MARKERS.has(nestedSlug));
}

function isDemoOrderOrCustomerValue(raw: string): boolean {
  return (
    /@example\.in/i.test(raw) ||
    /#?SN-204\d*\b/i.test(raw) ||
    /\b(Ananya Sharma|Meera Nair|Rhea Kapoor|Kavya Iyer|Diya Deshmukh)\b/i.test(raw)
  );
}

export function runOneTimeDemoStorageCleanup(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(DEMO_CLEANUP_KEY) === '1') return;

    // Scrub removed demo products from cart, wishlist, and recently viewed without affecting genuine items
    for (const key of [CART_STORAGE_KEY, WISHLIST_STORAGE_KEY, 'sn_store_recently_viewed_v1', 'sn_recently_viewed']) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((item) => !isRemovedDemoProductItem(item));
          if (filtered.length === 0) window.localStorage.removeItem(key);
          else if (filtered.length !== parsed.length) window.localStorage.setItem(key, JSON.stringify(filtered));
        }
      } catch {
        // ignore invalid JSON
      }
    }

    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k) keys.push(k);
    }

    for (const key of keys) {
      if (key === DEMO_CLEANUP_KEY || PRESERVED_PRODUCT_KEYS.has(key)) continue;
      if (/product|catalog/i.test(key) && !/order|customer/i.test(key)) continue;
      const val = window.localStorage.getItem(key);
      if (!val || !isDemoOrderOrCustomerValue(val)) continue;

      try {
        const parsed = JSON.parse(val) as unknown;
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((item) => !isDemoOrderOrCustomerValue(JSON.stringify(item)));
          if (filtered.length === 0) {
            window.localStorage.removeItem(key);
          } else if (filtered.length !== parsed.length) {
            window.localStorage.setItem(key, JSON.stringify(filtered));
          }
          continue;
        }
        if (parsed && typeof parsed === 'object') {
          const obj = parsed as Record<string, unknown>;
          let handledNestedArrays = false;
          for (const prop of Object.keys(obj)) {
            if (Array.isArray(obj[prop])) {
              handledNestedArrays = true;
              obj[prop] = (obj[prop] as unknown[]).filter(
                (item) => !isDemoOrderOrCustomerValue(JSON.stringify(item))
              );
            }
          }
          if (handledNestedArrays) {
            window.localStorage.setItem(key, JSON.stringify(obj));
            continue;
          }
        }
      } catch {
        // non-JSON string with demo marker
      }

      window.localStorage.removeItem(key);
    }

    window.localStorage.setItem(DEMO_CLEANUP_KEY, '1');
  } catch {
    // ignore localStorage errors
  }
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: Product[];
  isCartOpen: boolean;
  quickViewProduct: Product | null;
  toast: string | null;
  cartCount: number;
  subtotal: number;
  freeShippingThreshold: number;
  standardShippingFee: number;
  setFreeShippingConfig: (threshold: number, fee: number) => void;
  openCart: () => void;
  closeCart: () => void;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  addToCart: (item: Omit<CartItem, 'id'>, openDrawer?: boolean) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeFromCart: (lineId: string) => void;
  clearCart: () => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: number) => boolean;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(699);
  const [standardShippingFee, setStandardShippingFee] = useState(69);

  useEffect(() => {
    runOneTimeDemoStorageCleanup();
    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        setCart(JSON.parse(savedCart) as CartItem[]);
      }
      const savedWishlist = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWishlist) {
        setWishlist(JSON.parse(savedWishlist) as Product[]);
      }
    } catch {
      // ignore invalid localStorage data
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore quota errors
    }
  }, [wishlist, hydrated]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3200);
  }, []);

  const setFreeShippingConfig = useCallback((threshold: number, fee: number) => {
    setFreeShippingThreshold(threshold);
    setStandardShippingFee(fee);
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const openQuickView = useCallback((product: Product) => setQuickViewProduct(product), []);
  const closeQuickView = useCallback(() => setQuickViewProduct(null), []);

  const addToCart = useCallback(
    (incoming: Omit<CartItem, 'id'>, openDrawer = true) => {
      setCart((prev) => {
        if (incoming.itemType === 'product') {
          const existingIdx = prev.findIndex(
            (item) =>
              item.itemType === 'product' &&
              item.productId === incoming.productId &&
              (item.variant || '') === (incoming.variant || '') &&
              (item.personalisationNote || '') === (incoming.personalisationNote || '')
          );
          if (existingIdx >= 0) {
            const copy = [...prev];
            copy[existingIdx] = {
              ...copy[existingIdx],
              quantity: Math.min(20, copy[existingIdx].quantity + incoming.quantity),
            };
            return copy;
          }
        }
        const id = `${incoming.itemType}-${incoming.productId ?? 'box'}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;
        return [...prev, { ...incoming, id }];
      });
      showToast(`Added "${incoming.name}" to your bag.`);
      if (openDrawer) setIsCartOpen(true);
    },
    [showToast]
  );

  const updateQuantity = useCallback((lineId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.id !== lineId);
      }
      return prev.map((item) =>
        item.id === lineId ? { ...item, quantity: Math.min(20, quantity) } : item
      );
    });
  }, []);

  const removeFromCart = useCallback((lineId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== lineId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (product: Product) => {
      setWishlist((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        if (exists) {
          showToast(`Removed "${product.name}" from wishlist.`);
          return prev.filter((p) => p.id !== product.id);
        }
        showToast(`Saved "${product.name}" to your wishlist.`);
        return [product, ...prev];
      });
    },
    [showToast]
  );

  const isInWishlist = useCallback(
    (productId: number) => wishlist.some((p) => p.id === productId),
    [wishlist]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      wishlist,
      isCartOpen,
      quickViewProduct,
      toast,
      cartCount,
      subtotal,
      freeShippingThreshold,
      standardShippingFee,
      setFreeShippingConfig,
      openCart,
      closeCart,
      openQuickView,
      closeQuickView,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isInWishlist,
      showToast,
    }),
    [
      cart,
      wishlist,
      isCartOpen,
      quickViewProduct,
      toast,
      cartCount,
      subtotal,
      freeShippingThreshold,
      standardShippingFee,
      setFreeShippingConfig,
      openCart,
      closeCart,
      openQuickView,
      closeQuickView,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isInWishlist,
      showToast,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-sm bg-deep-brown text-warm-ivory font-label text-label-md shadow-atelier border border-rose-gold/30 flex items-center gap-2 no-print"
        >
          <span className="w-2 h-2 rounded-full bg-blush-pink shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
