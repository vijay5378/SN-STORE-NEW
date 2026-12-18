'use client';

import Link from 'next/link';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { StoreShell } from '@/components/store/StoreShell';
import { useStore } from '@/components/store/StoreContext';
import { formatINR, getCardThumbnailSrc, getProductImageAlt } from '@/lib/format';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useStore();

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
      <div className="mb-gutter-xl border-b border-outline-variant pb-gutter-md flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
            Saved Keepsakes
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Your Wishlist ({wishlist.length})
          </h1>
        </div>
        <Link href="/shop" className="font-label text-label-lg text-primary underline">
          Continue Browsing
        </Link>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <div className="w-14 h-14 rounded-full bg-blush-pink flex items-center justify-center text-primary">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-headline text-headline-sm text-on-surface">No saved pieces yet</h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Tap the heart icon on any anime collectible, poster, jewellery piece, accessory, or
            gift hamper to keep it close.
          </p>
          <Link
            href="/shop"
            className="px-6 py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg hover:bg-primary"
          >
            Explore Full Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {wishlist.map((p) => {
            const img = getCardThumbnailSrc(p.images[0] || '/images/hero-multi-category.jpg');
            const altText = getProductImageAlt(p.slug, p.name);
            return (
              <article
                key={p.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <Link href={`/product/${p.slug}`} className="block aspect-square bg-soft-beige">
                    <img src={img} alt={altText} loading="lazy" className="w-full h-full object-cover" />
                  </Link>
                  <div className="p-gutter-md">
                    <p className="font-label text-label-md text-on-surface-variant">
                      {p.category_name || 'Boutique'}
                    </p>
                    <Link
                      href={`/product/${p.slug}`}
                      className="font-editorial text-editorial-md text-on-surface hover:text-primary block"
                    >
                      {p.name}
                    </Link>
                    <p className="font-title text-title-md text-on-surface tabular-nums mt-1">
                      {formatINR(p.price)}
                    </p>
                  </div>
                </div>

                <div className="px-gutter-md pb-gutter-md flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() =>
                      addToCart({
                        itemType: 'product',
                        productId: p.id,
                        slug: p.slug,
                        name: p.name,
                        sku: p.sku,
                        variant: p.variants[0]?.name || 'Standard',
                        image: img,
                        unitPrice: p.price,
                        quantity: 1,
                      })
                    }
                    className="flex-1 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md inline-flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Move to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(p)}
                    aria-label={`Remove ${p.name} from wishlist`}
                    className="w-10 h-10 rounded-sm border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
