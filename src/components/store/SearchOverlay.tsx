'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatINR, getCardThumbnailSrc, getProductImageAlt } from '@/lib/format';
import type { Product } from '@/lib/types';

const QUICK_CATEGORIES = [
  { label: 'Newly Launched', href: '/shop?newArrival=1' },
  { label: 'Rings', href: '/shop?category=rings' },
  { label: 'Necklaces', href: '/shop?category=necklaces' },
  { label: 'Anime Statues', href: '/shop?category=anime-statues' },
  { label: 'Bottles', href: '/shop?category=bottles' },
  { label: 'Lamps', href: '/shop?category=lamps' },
  { label: 'Crochet Flowers', href: '/shop?category=crochet-flowers' },
  { label: 'Handmade Bags', href: '/shop?category=handmade-bags' },
];

export function SearchOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : '?bestseller=1';
        const res = await fetch(`/api/products${qs}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { products: Product[] };
          setResults(data.products.slice(0, 6));
        }
      } catch {
        // ignore aborted fetch
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-deep-brown/45 flex items-start justify-center p-gutter-md pt-12 sm:pt-20 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Search SN STORE"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-surface border border-outline-variant rounded-md max-w-2xl w-full shadow-atelier overflow-hidden">
        <div className="p-gutter-md border-b border-outline-variant flex items-center gap-3 bg-surface-container-lowest">
          <Search className="w-5 h-5 text-primary shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search necklaces, anime statues, crochet, bottles, lamps..."
            className="flex-1 bg-transparent text-body-lg text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center hover:bg-blush-pink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-gutter-md sm:p-gutter-lg max-h-[70vh] overflow-y-auto flex flex-col gap-gutter-md">
          {/* Quick Category Pills */}
          <div>
            <p className="font-label text-label-sm uppercase text-on-surface-variant mb-2">
              Browse Collections
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CATEGORIES.map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  onClick={onClose}
                  className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:border-primary hover:bg-blush-pink transition-colors"
                >
                  {c.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Search Matches */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-label text-label-sm uppercase text-on-surface-variant">
                {query.trim()
                  ? loading
                    ? 'Searching studio catalogue...'
                    : `Matching Pieces (${results.length})`
                  : 'Popular Boutique Pieces'}
              </p>
              <Link
                href={query.trim() ? `/shop?search=${encodeURIComponent(query.trim())}` : '/shop'}
                onClick={onClose}
                className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
              >
                <span>Open Full Catalogue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {results.length === 0 && !loading ? (
              <p className="font-body text-body-sm text-on-surface-variant py-4 text-center">
                No pieces matched &ldquo;{query}&rdquo;. Try searching for &ldquo;pearl&rdquo;,
                &ldquo;rose gold&rdquo;, or &ldquo;hamper&rdquo;.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {results.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-3 p-2.5 rounded-sm bg-surface-container-lowest border border-outline-variant hover:border-primary transition-colors"
                  >
                    <img
                      src={getCardThumbnailSrc(p.images[0] || '/images/hero-multi-category.jpg')}
                      alt={getProductImageAlt(p.slug, p.name)}
                      loading="lazy"
                      className="w-12 h-12 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-editorial text-editorial-sm text-on-surface truncate">
                        {p.name}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {p.category_name} · <span className="text-on-surface tabular-nums">{formatINR(p.price)}</span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
