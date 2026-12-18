'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '@/components/store/StoreContext';
import { formatINR, getCardThumbnailSrc } from '@/lib/format';

export default function CartClient() {
  const {
    cart,
    subtotal,
    freeShippingThreshold,
    standardShippingFee,
    updateQuantity,
    removeFromCart,
  } = useStore();

  const shippingFee = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : standardShippingFee;

  return (
    <div className="max-w-6xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
      <div className="mb-gutter-xl border-b border-outline-variant pb-gutter-md flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
            SN STORE Bag
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface">Your Shopping Bag</h1>
        </div>
        <Link href="/shop" className="font-label text-label-lg text-primary underline">
          Continue Shopping
        </Link>
      </div>

      {cart.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <div className="w-14 h-14 rounded-full bg-blush-pink flex items-center justify-center text-primary">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="font-headline text-headline-sm text-on-surface">Your bag is empty</h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Discover anime collectibles, stylish jewellery, chic accessories, or build your own gift
            hamper filled with special surprises.
          </p>
          <div className="flex flex-wrap gap-gutter-md justify-center">
            <Link
              href="/shop"
              className="px-6 py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg hover:bg-primary"
            >
              Browse Shop
            </Link>
            <Link
              href="/build-gift-hamper"
              className="px-6 py-3 rounded-sm border border-deep-brown text-on-surface font-label text-label-lg hover:bg-blush-pink"
            >
              Build Your Gift Hamper
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            {cart.map((item) => (
              <div
                key={item.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md sm:p-gutter-lg flex gap-gutter-md"
              >
                <img
                  src={getCardThumbnailSrc(item.image || '/images/hero-multi-category.jpg')}
                  alt={item.name}
                  loading="lazy"
                  className="w-24 h-24 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                />
                <div className="flex-1 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-editorial text-editorial-lg text-on-surface">
                        {item.name}
                      </h2>
                      {item.variant && (
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Option: {item.variant}
                        </p>
                      )}
                      {item.customBox && (
                        <div className="mt-1 text-body-sm text-on-surface-variant">
                          <p>Pieces: {item.customBox.items.map((x) => x.name).join(', ')}</p>
                          {item.customBox.extras.length > 0 && (
                            <p>Extras: {item.customBox.extras.map((x) => x.name).join(', ')}</p>
                          )}
                        </div>
                      )}
                      {item.personalisationNote && (
                        <p className="font-body text-body-sm text-primary italic mt-1">
                          Gift Note: &ldquo;{item.personalisationNote}&rdquo;
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-on-surface-variant hover:text-error p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-outline-variant rounded-sm bg-surface">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="px-3 py-1.5 hover:bg-surface-container-low"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 py-1.5 font-label text-label-md tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-3 py-1.5 hover:bg-surface-container-low"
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
            ))}
          </div>

          <aside className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md sticky top-24">
            <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
              Bag Summary
            </h2>
            <div className="flex flex-col gap-2 font-body text-body-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Shipping</span>
                <span className={shippingFee === 0 ? 'text-success' : 'tabular-nums'}>
                  {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-outline-variant font-title text-title-lg">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatINR(subtotal + shippingFee)}</span>
              </div>
            </div>
            <Link
              href="/checkout"
              className="w-full py-3.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-lg text-center transition-colors"
            >
              Proceed to Checkout
            </Link>
            <p className="font-body text-body-sm text-on-surface-variant text-center">
              Complimentary gift wrapping &amp; personal note at checkout
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
