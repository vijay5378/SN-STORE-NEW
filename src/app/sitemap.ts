import type { MetadataRoute } from 'next';
import { listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const staticRoutes = [
    '',
    '/shop',
    '/collections/newly-launched',
    '/collections/rings',
    '/collections/anime',
    '/collections/earrings',
    '/collections/bracelets',
    '/collections/gift-hampers',
    '/collections/personalised-gifts',
    '/collections/bestsellers',
    '/build-gift-hamper',
    '/account',
    '/track-order',
    '/about',
    '/contact',
    '/faq',
    '/policies/shipping',
    '/policies/cancellation',
    '/policies/privacy',
    '/policies/terms',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const products = listProducts().map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    lastModified: new Date(p.updated_at),
  }));

  return [...staticRoutes, ...products];
}
