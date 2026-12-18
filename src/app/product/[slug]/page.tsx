import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductCard } from '@/components/store/ProductCard';
import { ProductDetailClient } from '@/components/store/ProductDetailClient';
import { StoreShell } from '@/components/store/StoreShell';
import {
  getProductBySlug,
  getProductReviews,
  getRelatedProducts,
  getStoreSettings,
} from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    return { title: 'Product Not Found' };
  }
  return {
    title: `${product.name} · Jewellery`,
    description: `${product.short_description} ${product.materials || ''} ${product.dimensions || ''}`.trim(),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || !product.is_active) {
    notFound();
  }

  const related = getRelatedProducts(product, 3);
  const reviews = getProductReviews(product.id);
  const settings = getStoreSettings();

  return (
    <StoreShell>
      <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-gutter-lg flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface-variant"
        >
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          {product.parent_category_name && product.parent_category_slug && (
            <>
              <span aria-hidden="true">&gt;</span>
              <Link
                href={`/shop?category=${product.parent_category_slug}`}
                className="hover:text-primary"
              >
                {product.parent_category_name}
              </Link>
            </>
          )}
          <span aria-hidden="true">&gt;</span>
          <Link
            href={`/shop?category=${product.category_slug || 'all'}`}
            className="hover:text-primary"
          >
            {product.category_name || 'Shop'}
          </Link>
          <span aria-hidden="true">&gt;</span>
          <span className="text-on-surface font-medium">{product.name}</span>
        </nav>

        <ProductDetailClient
          product={product}
          initialReviews={reviews}
          freeShippingThreshold={settings.freeShippingThreshold}
          whatsappNumber={settings.whatsappNumber}
        />

        {/* Product Recommendations */}
        <section className="mt-section-md pt-section-sm border-t border-outline-variant">
          <h2 className="font-headline text-headline-md text-on-surface mb-gutter-lg">
            Pair It With
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}

            <Link
              href="/build-gift-hamper"
              className="bg-blush-pink border border-outline-variant rounded-md overflow-hidden hover:border-primary flex flex-col justify-between p-gutter-lg transition-colors"
            >
              <div>
                <p className="font-label text-label-md text-primary uppercase">Make It A Gift</p>
                <h3 className="font-editorial text-editorial-lg text-on-primary-container mt-2">
                  Add to a Custom Gift Hamper
                </h3>
                <p className="font-body text-body-sm text-on-primary-container mt-2">
                  Pair this piece with collectibles, accessories, extras, and a personal message card.
                </p>
              </div>
              <span className="font-label text-label-lg text-deep-brown underline mt-4">
                Build Your Hamper →
              </span>
            </Link>
          </div>
        </section>
      </div>
    </StoreShell>
  );
}
