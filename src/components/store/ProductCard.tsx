'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { formatINR, getCardThumbnailSrc, getProductImageAlt } from '@/lib/format';
import type { Product } from '@/lib/types';
import { useStore } from './StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, openQuickView, toggleWishlist, isInWishlist } = useStore();
  const wishlisted = isInWishlist(product.id);
  const rawImage = product.images[0] || '/images/hero-multi-category.jpg';
  const primaryImage = getCardThumbnailSrc(rawImage);
  const altText = getProductImageAlt(product.slug, product.name);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden flex flex-col justify-between h-full hover:border-dusty-rose transition-colors duration-state-change">
      <div>
        <div className="relative aspect-[3/4] overflow-hidden bg-surface-container-low">
          <Link href={`/product/${product.slug}`} className="block w-full h-full">
            <img
              src={primaryImage}
              alt={altText}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-image-zoom ease-image-zoom"
            />
          </Link>

          {product.badge && (
            <span
              className={`absolute top-3 left-3 px-2.5 py-1 rounded-sm font-label text-label-md border border-outline-variant ${
                product.badge === 'Gift Ready'
                  ? 'bg-soft-lavender text-on-tertiary'
                  : product.badge === 'New Arrival' || product.badge === 'Everyday Edit'
                    ? 'bg-blush-pink text-on-primary-container'
                    : 'bg-surface-container-lowest text-on-surface'
              }`}
            >
              {product.badge}
            </span>
          )}

          {outOfStock && (
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-sm bg-deep-brown text-warm-ivory font-label text-label-sm">
              Sold Out
            </span>
          )}

          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute top-3 right-3 w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center transition-colors duration-state-change ${
              wishlisted
                ? 'bg-blush-pink text-primary border-primary'
                : 'bg-surface-container-lowest text-on-surface hover:bg-blush-pink'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-primary text-primary' : ''}`} />
          </button>
        </div>

        <div className="p-gutter-md flex flex-col gap-gutter-xs">
          <p className="font-label text-label-md text-on-surface-variant">
            {product.category_name || 'Boutique Piece'}
          </p>
          <Link
            href={`/product/${product.slug}`}
            className="hover:text-primary transition-colors duration-state-change"
          >
            <h3 className="font-editorial text-editorial-md text-on-surface line-clamp-1">
              {product.name}
            </h3>
          </Link>
          <div className="flex items-baseline gap-2">
            <p className="font-title text-title-md text-on-surface tabular-nums">
              {formatINR(product.price)}
            </p>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <>
                <p className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                  {formatINR(product.compare_at_price)}
                </p>
                <span className="font-label text-label-sm text-primary">
                  {Math.round(
                    ((product.compare_at_price - product.price) / product.compare_at_price) * 100
                  )}
                  % OFF
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <footer className="px-gutter-md pb-gutter-md grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onClick={() => openQuickView(product)}
          className="px-gutter-sm py-2 rounded-sm border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low font-label text-label-md transition-colors duration-state-change"
        >
          Quick View
        </button>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() =>
            addToCart({
              itemType: 'product',
              productId: product.id,
              slug: product.slug,
              name: product.name,
              sku: product.sku,
              variant: product.variants[0]?.name || 'Standard',
              image: primaryImage,
              unitPrice: product.price,
              quantity: 1,
            })
          }
          className="px-gutter-sm py-2 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-45 disabled:cursor-not-allowed font-label text-label-md transition-colors duration-state-change"
        >
          {outOfStock ? 'Out of Stock' : 'Add to Bag'}
        </button>
      </footer>
    </article>
  );
}
