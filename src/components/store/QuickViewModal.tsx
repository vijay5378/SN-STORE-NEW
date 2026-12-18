'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { formatINR, getCardThumbnailSrc, getProductImageAlt } from '@/lib/format';
import { useStore } from './StoreContext';

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView, addToCart } = useStore();
  const [selectedVariant, setSelectedVariant] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedVariant(quickViewProduct.variants[0]?.name || 'Standard');
      setNote('');
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const rawImg = quickViewProduct.images[0] || '/images/hero-multi-category.jpg';
  const img = getCardThumbnailSrc(rawImg);
  const altText = getProductImageAlt(quickViewProduct.slug, quickViewProduct.name);
  const outOfStock = quickViewProduct.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md sm:p-gutter-lg bg-deep-brown/45 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${quickViewProduct.name}`}
    >
      <div className="absolute inset-0" onClick={closeQuickView} aria-hidden="true" />
      <div className="relative bg-surface border border-outline-variant rounded-md max-w-2xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-atelier max-h-[90vh] overflow-y-auto">
        <div className="bg-soft-beige aspect-[3/4]">
          <img src={img} alt={altText} loading="lazy" className="w-full h-full object-cover" />
        </div>
        <div className="p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-primary uppercase">
                {quickViewProduct.category_name || 'Boutique'}
              </span>
              <button
                type="button"
                onClick={closeQuickView}
                aria-label="Close quick view"
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center hover:bg-blush-pink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="font-headline text-headline-sm text-on-surface">
              {quickViewProduct.name}
            </h3>
            <p className="font-title text-title-lg text-on-surface tabular-nums">
              {formatINR(quickViewProduct.price)}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              {quickViewProduct.short_description}
            </p>

            {quickViewProduct.variants.length > 0 && (
              <div className="pt-1">
                <p className="font-label text-label-md text-on-surface mb-1.5">
                  Finish: <span className="text-primary">{selectedVariant}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.variants.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => setSelectedVariant(v.name)}
                      className={`px-3 py-1.5 rounded-sm font-label text-label-md border transition-colors ${
                        selectedVariant === v.name
                          ? 'border-2 border-primary bg-surface-container-lowest text-on-surface'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary'
                      }`}
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {quickViewProduct.is_personalisable && (
              <div className="pt-1">
                <label className="block font-label text-label-md text-on-surface mb-1">
                  Optional Gift Note / Engraving
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Initials or a short keepsake note..."
                  className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm focus:border-primary focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-gutter-sm pt-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                addToCart({
                  itemType: 'product',
                  productId: quickViewProduct.id,
                  slug: quickViewProduct.slug,
                  name: quickViewProduct.name,
                  sku: quickViewProduct.sku,
                  variant: selectedVariant,
                  image: img,
                  unitPrice: quickViewProduct.price,
                  quantity: 1,
                  personalisationNote: note.trim(),
                });
                closeQuickView();
              }}
              className="w-full py-3 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-45 font-label text-label-lg transition-colors duration-state-change"
            >
              {outOfStock ? 'Sold Out' : 'Add to Bag'}
            </button>
            <Link
              href={`/product/${quickViewProduct.slug}`}
              onClick={closeQuickView}
              className="w-full py-2.5 rounded-sm border border-outline-variant text-center font-label text-label-md text-on-surface hover:bg-surface-container-low"
            >
              View Full Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
