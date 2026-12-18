'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatINR, getCardThumbnailSrc, getProductImageAlt } from '@/lib/format';
import type { Product } from '@/lib/types';

const STORAGE_KEY = 'sn_recently_viewed';

interface RecentItem {
  id: number;
  slug: string;
  name: string;
  category_name?: string;
  price: number;
  image: string;
}

export function RecentlyViewedSection({ currentProduct }: { currentProduct: Product }) {
  const [recent, setRecent] = useState<RecentItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed: RecentItem[] = raw ? (JSON.parse(raw) as RecentItem[]) : [];
      const others = parsed.filter((item) => item.id !== currentProduct.id).slice(0, 4);
      setRecent(others);

      const entry: RecentItem = {
        id: currentProduct.id,
        slug: currentProduct.slug,
        name: currentProduct.name,
        category_name: currentProduct.category_name,
        price: currentProduct.price,
        image: currentProduct.images[0] || '/images/hero-multi-category.jpg',
      };
      const next = [entry, ...parsed.filter((item) => item.id !== currentProduct.id)].slice(0, 8);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage errors
    }
  }, [currentProduct]);

  if (recent.length === 0) return null;

  return (
    <section className="pt-gutter-xl border-t border-outline-variant">
      <div className="flex items-end justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider">
            Your Browsing History
          </p>
          <h2 className="font-headline text-headline-md text-on-surface">
            Recently Viewed Products
          </h2>
        </div>
        <Link href="/shop" className="font-label text-label-md text-primary underline">
          Explore All
        </Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
        {recent.map((item) => (
          <Link
            key={item.id}
            href={`/product/${item.slug}`}
            className="group bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden hover:border-dusty-rose transition-colors"
          >
            <div className="aspect-[3/4] overflow-hidden bg-surface-container-low">
              <img
                src={getCardThumbnailSrc(item.image)}
                alt={getProductImageAlt(item.slug, item.name)}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-image-zoom ease-image-zoom"
              />
            </div>
            <div className="p-gutter-md">
              <p className="font-label text-label-sm text-on-surface-variant">
                {item.category_name || 'SN STORE'}
              </p>
              <p className="font-editorial text-editorial-md text-on-surface line-clamp-1 mt-0.5">
                {item.name}
              </p>
              <p className="font-title text-title-md text-on-surface tabular-nums mt-1">
                {formatINR(item.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
