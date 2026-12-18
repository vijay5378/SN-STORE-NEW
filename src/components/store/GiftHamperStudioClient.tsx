'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Gift, Sparkles } from 'lucide-react';
import { formatINR, getCardThumbnailSrc } from '@/lib/format';
import type { GiftBoxOption, Product } from '@/lib/types';
import { useStore } from './StoreContext';

const CARD_STYLES = [
  { id: 'classic-ivory', name: 'Classic Ivory Cotton Card', desc: 'Warm minimalist border typography' },
  { id: 'sakura-blush', name: 'Blush Sakura Keepsake Card', desc: 'Soft blush crest card for anime & gifting' },
  { id: 'lavender-foil', name: 'Lavender Studio Note Card', desc: 'Pastel lavender keepsake stationery' },
] as const;

export function GiftHamperStudioClient({
  boxes,
  extras,
  packaging,
  products,
  freeShippingThreshold,
}: {
  boxes: GiftBoxOption[];
  extras: GiftBoxOption[];
  packaging: GiftBoxOption[];
  products: Product[];
  freeShippingThreshold: number;
}) {
  const router = useRouter();
  const { addToCart } = useStore();

  const [selectedBoxId, setSelectedBoxId] = useState<number>(boxes[0]?.id ?? 0);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>(
    products.slice(0, 2).map((p) => p.id)
  );
  const [selectedExtraIds, setSelectedExtraIds] = useState<number[]>(
    extras[0] ? [extras[0].id] : []
  );
  const [selectedPackagingId, setSelectedPackagingId] = useState<number>(packaging[0]?.id ?? 0);
  const [selectedCardStyle, setSelectedCardStyle] = useState<string>(CARD_STYLES[0].name);
  const [giftMessage, setGiftMessage] = useState(
    'Wishing you a day full of anime magic, little surprises, and happy memories!'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const selectedBox = boxes.find((b) => b.id === selectedBoxId) ?? boxes[0];
  const selectedPackaging =
    packaging.find((p) => p.id === selectedPackagingId) ?? packaging[0];

  const selectedProducts = useMemo(
    () => products.filter((p) => selectedProductIds.includes(p.id)),
    [products, selectedProductIds]
  );
  const selectedExtras = useMemo(
    () => extras.filter((e) => selectedExtraIds.includes(e.id)),
    [extras, selectedExtraIds]
  );

  const uniqueCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (p.category_slug && p.category_name) {
        map.set(p.category_slug, p.category_name);
      }
    }
    return Array.from(map.entries());
  }, [products]);

  const visibleProducts = useMemo(() => {
    if (categoryFilter === 'all') return products;
    return products.filter((p) => p.category_slug === categoryFilter);
  }, [products, categoryFilter]);

  const total = useMemo(() => {
    const boxCost = selectedBox?.price ?? 0;
    const packCost = selectedPackaging?.price ?? 0;
    const prodCost = selectedProducts.reduce((s, p) => s + p.price, 0);
    const extraCost = selectedExtras.reduce((s, e) => s + e.price, 0);
    return boxCost + packCost + prodCost + extraCost;
  }, [selectedBox, selectedPackaging, selectedProducts, selectedExtras]);

  function toggleProduct(id: number) {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleExtra(id: number) {
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleAddGiftHamper(goCheckout = false) {
    if (!selectedBox || selectedProducts.length === 0) return;

    addToCart(
      {
        itemType: 'custom_gift_box',
        name: `Custom ${selectedBox.name} (${selectedProducts.length} items)`,
        variant: `${selectedPackaging?.name || 'Blush Silk Ribbon'} · ${selectedCardStyle}`,
        image: selectedBox.image || '/images/gift-hamper-studio.jpg',
        unitPrice: total,
        quantity: 1,
        personalisationNote: giftMessage.trim(),
        customBox: {
          boxId: selectedBox.id,
          boxName: selectedBox.name,
          boxPrice: selectedBox.price,
          items: selectedProducts.map((p) => ({
            productId: p.id,
            name: p.name,
            price: p.price,
            image: p.images[0] || '/images/hero-multi-category.jpg',
          })),
          extras: selectedExtras.map((e) => ({
            optionId: e.id,
            name: e.name,
            price: e.price,
          })),
          packagingId: selectedPackaging?.id ?? 0,
          packagingName: selectedPackaging?.name ?? 'Blush Silk Ribbon',
          packagingPrice: selectedPackaging?.price ?? 0,
          cardStyle: selectedCardStyle,
          giftMessage: giftMessage.trim(),
        },
      },
      !goCheckout
    );

    if (goCheckout) {
      router.push('/checkout');
    }
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
      {/* Header & 5-Step Progress Indicator */}
      <div className="mb-gutter-xl">
        <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
          Gift Hamper Studio
        </p>
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface mb-2">
          Build Your Own Gift Hamper
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-2xl mb-gutter-md">
          Create a personalised gift hamper filled with your favourite products and special surprises.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
          {[
            { step: 'Step 1', label: 'Choose Hamper Style', active: Boolean(selectedBox) },
            { step: 'Step 2', label: 'Select Products', active: selectedProducts.length > 0 },
            { step: 'Step 3', label: 'Add Special Extras', active: selectedExtras.length > 0 },
            { step: 'Step 4', label: 'Choose Gift Packaging', active: Boolean(selectedPackaging) },
            { step: 'Step 5', label: 'Add Personal Message', active: Boolean(giftMessage.trim()) },
          ].map((s) => (
            <div
              key={s.step}
              className={`p-3 rounded-sm border transition-colors ${
                s.active
                  ? 'bg-blush-pink border-primary'
                  : 'bg-surface-container-lowest border-outline-variant'
              }`}
            >
              <p className="font-label text-label-md text-primary">{s.step}</p>
              <p className="font-body text-body-sm font-medium text-on-surface">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Steps 1-5 */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
          {/* Step 1: Choose Your Hamper Style */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
            <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
              1. Choose Your Hamper Style
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              {boxes.map((box) => {
                const active = box.id === selectedBox?.id;
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => setSelectedBoxId(box.id)}
                    className={`text-left p-gutter-md rounded-sm border transition-colors flex flex-col justify-between ${
                      active
                        ? 'border-2 border-primary bg-surface-container-low'
                        : 'border-outline-variant bg-surface-container-lowest hover:border-primary'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-editorial text-editorial-md text-on-surface">{box.name}</p>
                        {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        {box.subtitle}
                      </p>
                    </div>
                    <p className="font-title text-title-md text-on-surface tabular-nums mt-3">
                      {formatINR(box.price)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Select Your Products */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-md">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  2. Select Your Products
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Mix &amp; match anime figurines, merch, posters, jewellery, accessories &amp; gifts.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-2.5 py-1 rounded-full font-label text-label-sm border ${
                    categoryFilter === 'all'
                      ? 'bg-deep-brown text-pure-white border-deep-brown'
                      : 'border-outline-variant text-on-surface-variant hover:border-primary'
                  }`}
                >
                  All
                </button>
                {uniqueCategories.map(([slug, name]) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setCategoryFilter(slug)}
                    className={`px-2.5 py-1 rounded-full font-label text-label-sm border ${
                      categoryFilter === slug
                        ? 'bg-deep-brown text-pure-white border-deep-brown'
                        : 'border-outline-variant text-on-surface-variant hover:border-primary'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {visibleProducts.map((p) => {
                const checked = selectedProductIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center gap-gutter-md p-3 rounded-sm border cursor-pointer transition-colors ${
                      checked
                        ? 'border-primary bg-surface-container-low'
                        : 'border-outline-variant hover:border-primary'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProduct(p.id)}
                      className="rounded-sm text-primary focus:ring-primary"
                    />
                    <img
                      src={getCardThumbnailSrc(p.images[0] || '/images/hero-multi-category.jpg')}
                      alt={p.name}
                      loading="lazy"
                      className="w-12 h-12 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-editorial text-editorial-sm text-on-surface truncate">
                        {p.name}
                      </p>
                      <p className="font-label text-label-sm text-primary">
                        {p.category_name}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {formatINR(p.price)}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 3 & 4: Add Special Extras & Choose Gift Packaging */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-sm">
                3. Add Special Extras
              </h2>
              <div className="flex flex-col gap-gutter-xs">
                {extras.map((extra) => {
                  const checked = selectedExtraIds.includes(extra.id);
                  return (
                    <label
                      key={extra.id}
                      className={`flex items-center justify-between p-2.5 rounded-sm border cursor-pointer transition-colors ${
                        checked ? 'border-primary bg-surface-container-low' : 'border-outline-variant'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-body text-body-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleExtra(extra.id)}
                          className="rounded-sm text-primary"
                        />
                        <span>{extra.name}</span>
                      </span>
                      <span className="font-label text-label-md tabular-nums">
                        +{formatINR(extra.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-sm">
                4. Choose Gift Packaging
              </h2>
              <div className="flex flex-col gap-gutter-xs">
                {packaging.map((pack) => {
                  const active = pack.id === selectedPackaging?.id;
                  return (
                    <label
                      key={pack.id}
                      className={`flex items-center justify-between p-2.5 rounded-sm border cursor-pointer transition-colors ${
                        active ? 'border-primary bg-surface-container-low' : 'border-outline-variant'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-body text-body-sm">
                        <input
                          type="radio"
                          name="packaging"
                          checked={active}
                          onChange={() => setSelectedPackagingId(pack.id)}
                          className="text-primary"
                        />
                        <span>{pack.name}</span>
                      </span>
                      <span className="font-label text-label-md tabular-nums">
                        {pack.price === 0 ? 'Free' : `+${formatINR(pack.price)}`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Step 5: Add a Personal Message & Greeting Card Style */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface mb-1">
                5. Add a Personal Message
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Choose a complimentary greeting card style and write a heartfelt personal note.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              {CARD_STYLES.map((card) => {
                const active = selectedCardStyle === card.name;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedCardStyle(card.name)}
                    className={`p-3 rounded-sm border text-left transition-colors ${
                      active
                        ? 'border-2 border-primary bg-blush-pink/40'
                        : 'border-outline-variant hover:border-primary'
                    }`}
                  >
                    <p className="font-label text-label-md text-on-surface">{card.name}</p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                      {card.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div>
              <label htmlFor="gift-note" className="sr-only">
                Personalised gift hamper message
              </label>
              <textarea
                id="gift-note"
                rows={3}
                maxLength={240}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Write a heartfelt note for your greeting card..."
                className="w-full rounded-sm border border-outline-variant bg-surface p-3 text-body-md text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Right: Live Gift Hamper Preview & Auto Total */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Live Gift Hamper Preview
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blush-pink text-on-primary-container font-label text-label-md">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{selectedProducts.length} selected</span>
            </span>
          </div>

          <div className="relative rounded-md overflow-hidden border border-outline-variant bg-soft-beige">
            <img
              src={selectedBox?.image || '/images/gift-hamper-studio.jpg'}
              alt={selectedBox?.name || 'Custom gift hamper preview'}
              className="w-full aspect-[4/3] object-cover"
            />
            {selectedProducts.length > 0 && (
              <div className="flex gap-1.5 p-2 bg-surface/90 border-t border-outline-variant overflow-x-auto">
                {selectedProducts.map((p) => (
                  <img
                    key={p.id}
                    src={p.images[0] || '/images/hero-multi-category.jpg'}
                    alt={p.name}
                    title={p.name}
                    className="w-10 h-10 object-cover rounded-sm border border-outline-variant shrink-0"
                  />
                ))}
              </div>
            )}
            <div className="p-gutter-md bg-surface-container-low border-t border-outline-variant">
              <p className="font-label text-label-sm text-primary uppercase">
                Greeting Card Preview · {selectedCardStyle}
              </p>
              <p className="font-editorial text-editorial-md italic text-on-surface mt-1">
                &ldquo;
                {giftMessage.trim() || 'Your personalised message will appear here.'}
                &rdquo;
              </p>
            </div>
          </div>

          {/* Itemized Breakdown */}
          <div className="flex flex-col gap-1.5 border-b border-outline-variant pb-gutter-md font-body text-body-sm">
            {selectedBox && (
              <div className="flex justify-between">
                <span className="text-on-surface font-medium">{selectedBox.name}</span>
                <span className="tabular-nums text-on-surface">{formatINR(selectedBox.price)}</span>
              </div>
            )}
            {selectedProducts.map((p) => (
              <div key={p.id} className="flex justify-between text-on-surface-variant">
                <span>{p.name}</span>
                <span className="tabular-nums text-on-surface">{formatINR(p.price)}</span>
              </div>
            ))}
            {selectedExtras.map((e) => (
              <div key={e.id} className="flex justify-between text-on-surface-variant">
                <span>+ {e.name}</span>
                <span className="tabular-nums text-on-surface">{formatINR(e.price)}</span>
              </div>
            ))}
            {selectedPackaging && (
              <div className="flex justify-between text-on-surface-variant">
                <span>{selectedPackaging.name}</span>
                <span className="tabular-nums text-on-surface">
                  {selectedPackaging.price === 0 ? 'Free' : formatINR(selectedPackaging.price)}
                </span>
              </div>
            )}
          </div>

          {/* Calculated Total */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">
                Total Hamper Value
              </p>
              <p className="font-body text-body-sm text-success">
                {total >= freeShippingThreshold
                  ? 'Free pan-India shipping unlocked'
                  : `Add ${formatINR(freeShippingThreshold - total)} for free shipping`}
              </p>
            </div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {formatINR(total)}
            </p>
          </div>

          {selectedProducts.length === 0 && (
            <p className="font-body text-body-sm text-error">
              Please select at least 1 product in Step 2 to build your hamper.
            </p>
          )}

          {/* Add to Bag */}
          <div className="flex flex-col gap-gutter-xs">
            <button
              type="button"
              disabled={selectedProducts.length === 0}
              onClick={() => handleAddGiftHamper(false)}
              className="w-full py-3.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-45 font-label text-label-lg transition-colors duration-state-change inline-flex items-center justify-center gap-2"
            >
              <Gift className="w-4 h-4" />
              <span>Add Completed Gift Hamper to Bag</span>
            </button>
            <button
              type="button"
              disabled={selectedProducts.length === 0}
              onClick={() => handleAddGiftHamper(true)}
              className="w-full py-2.5 rounded-sm border border-deep-brown bg-blush-pink text-on-primary-container hover:bg-soft-lavender disabled:opacity-45 font-label text-label-md transition-colors"
            >
              Add Hamper &amp; Proceed to Checkout
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
