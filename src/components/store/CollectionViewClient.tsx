'use client';

import React, { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { Product } from '@/lib/types';
import { ProductCard } from './ProductCard';

export function CollectionViewClient({ products }: { products: Product[] }) {
  const [priceBand, setPriceBand] = useState<'all' | 'under-499' | '500-999' | '1000-plus'>('all');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyPersonalisable, setOnlyPersonalisable] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (priceBand === 'under-499' && p.price > 499) return false;
      if (priceBand === '500-999' && (p.price < 500 || p.price > 999)) return false;
      if (priceBand === '1000-plus' && p.price < 1000) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyPersonalisable && !p.is_personalisable) return false;
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        sorted.sort((a, b) => Number(b.is_new_arrival) - Number(a.is_new_arrival) || b.id - a.id);
        break;
      default:
        sorted.sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller) || a.id - b.id);
    }
    return sorted;
  }, [products, priceBand, onlyInStock, onlyPersonalisable, sortBy]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-outline-variant">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant mr-1">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filter:</span>
          </span>
          {[
            { key: 'all', label: 'All Prices' },
            { key: 'under-499', label: 'Under ₹499' },
            { key: '500-999', label: '₹500 – ₹999' },
            { key: '1000-plus', label: '₹1,000+' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPriceBand(opt.key as typeof priceBand)}
              className={`px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
                priceBand === opt.key
                  ? 'bg-deep-brown text-pure-white border-deep-brown'
                  : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:border-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm cursor-pointer">
            <input
              type="checkbox"
              checked={onlyPersonalisable}
              onChange={(e) => setOnlyPersonalisable(e.target.checked)}
              className="rounded-sm text-primary"
            />
            <span>Personalisable</span>
          </label>

          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm cursor-pointer">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="rounded-sm text-primary"
            />
            <span>In Stock</span>
          </label>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort collection"
            className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center">
          <p className="font-headline text-headline-sm text-on-surface">
            No pieces matched those filters
          </p>
          <button
            type="button"
            onClick={() => {
              setPriceBand('all');
              setOnlyInStock(false);
              setOnlyPersonalisable(false);
            }}
            className="mt-3 px-5 py-2 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
