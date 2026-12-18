'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatINR, getCardThumbnailSrc } from '@/lib/format';
import { useStore } from './StoreContext';

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    closeCart,
    cartCount,
    subtotal,
    freeShippingThreshold,
    updateQuantity,
    removeFromCart,
  } = useStore();

  if (!isCartOpen) return null;

  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-deep-brown/45 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="absolute inset-0" onClick={closeCart} aria-hidden="true" />
      <aside className="relative w-full max-w-md bg-surface h-full flex flex-col justify-between border-l border-outline-variant shadow-atelier animate-drawer-in">
        <div className="p-gutter-lg border-b border-outline-variant flex items-center justify-between bg-surface-container-lowest">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Your Shopping Bag</h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {cartCount === 0
                ? 'Empty bag'
                : `${cartCount} ${cartCount === 1 ? 'item' : 'items'} · ${
                    remainingForFreeShipping === 0
                      ? 'Free shipping unlocked'
                      : `Add ${formatINR(remainingForFreeShipping)} for free shipping`
                  }`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center hover:bg-blush-pink transition-colors duration-state-change"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shipping progress indicator */}
        <div className="px-gutter-lg py-2.5 bg-surface-container-low border-b border-outline-variant">
          <div className="h-1.5 w-full bg-soft-beige rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
          {cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 gap-gutter-md">
              <div className="w-14 h-14 rounded-full bg-blush-pink flex items-center justify-center text-primary">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <p className="font-headline text-headline-sm text-on-surface">Your bag is waiting</p>
                <p className="font-body text-body-sm text-on-surface-variant mt-1 max-w-xs">
                  Explore anime collectibles, stylish jewellery, accessories, or curate a custom gift
                  hamper.
                </p>
              </div>
              <div className="flex flex-wrap gap-gutter-sm justify-center">
                <Link
                  href="/shop"
                  onClick={closeCart}
                  className="px-5 py-2.5 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
                >
                  Shop Collection
                </Link>
                <Link
                  href="/build-gift-hamper"
                  onClick={closeCart}
                  className="px-5 py-2.5 rounded-sm border border-deep-brown text-on-surface font-label text-label-md hover:bg-blush-pink"
                >
                  Build a Gift Hamper
                </Link>
              </div>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-gutter-md pb-gutter-md border-b border-outline-variant"
              >
                <img
                  src={getCardThumbnailSrc(item.image || '/images/hero-multi-category.jpg')}
                  alt={item.name}
                  loading="lazy"
                  className="w-20 h-20 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial text-editorial-md text-on-surface leading-snug">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-on-surface-variant hover:text-error p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.variant && (
                      <p className="font-body text-body-sm text-on-surface-variant">{item.variant}</p>
                    )}
                    {item.customBox && (
                      <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                        Includes: {item.customBox.items.map((i) => i.name).join(', ')}
                      </p>
                    )}
                    {item.personalisationNote && (
                      <p className="font-body text-body-sm text-primary italic mt-0.5 line-clamp-2">
                        Note: &ldquo;{item.personalisationNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center border border-outline-variant rounded-sm bg-surface-container-lowest">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2 py-1 text-on-surface hover:bg-surface-container-low"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 py-1 font-label text-label-md tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2 py-1 text-on-surface hover:bg-surface-container-low"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="font-title text-title-md text-on-surface tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer actions */}
        {cart.length > 0 && (
          <div className="p-gutter-lg border-t border-outline-variant bg-surface-container-low flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
              <span className="font-title text-title-lg text-on-surface tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-gutter-sm">
              <Link
                href="/checkout"
                onClick={closeCart}
                className="w-full py-3 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-lg text-center transition-colors duration-state-change"
              >
                Proceed to Checkout
              </Link>
              <Link
                href="/cart"
                onClick={closeCart}
                className="w-full py-2.5 rounded-sm border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-blush-pink font-label text-label-md text-center transition-colors duration-state-change"
              >
                View Full Bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
