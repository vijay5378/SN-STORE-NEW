import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CollectionViewClient } from '@/components/store/CollectionViewClient';
import { StoreShell } from '@/components/store/StoreShell';
import { listCategories, listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

const SPECIAL_COLLECTIONS: Record<
  string,
  {
    name: string;
    eyebrow: string;
    description: string;
    image: string;
    bgClass: string;
    filter: {
      bestseller?: boolean;
      newArrival?: boolean;
      personalisable?: boolean;
      category?: string;
      keyword?: string;
    };
  }
> = {
  'newly-launched': {
    name: 'Newly Launched',
    eyebrow: 'Fresh From Our Studio',
    description:
      'Our latest arrivals — newly launched ₹100 adjustable rings, pastel accessories, and anime collectibles.',
    image: '/images/sn-ring-06.jpg',
    bgClass: 'bg-soft-lavender',
    filter: { newArrival: true },
  },
  'new-arrivals': {
    name: 'Newly Launched',
    eyebrow: 'Fresh From Our Studio',
    description:
      'Our latest arrivals — newly launched ₹100 adjustable rings, pastel accessories, and anime collectibles.',
    image: '/images/sn-ring-06.jpg',
    bgClass: 'bg-soft-lavender',
    filter: { newArrival: true },
  },
  bestsellers: {
    name: 'Bestselling Pieces',
    eyebrow: 'Most Loved Keepsakes',
    description:
      'Our community’s timeless favourites—anime desk figures, everyday jewellery, and ready-to-gift hampers.',
    image: '/images/hero-multi-category.jpg',
    bgClass: 'bg-blush-pink',
    filter: { bestseller: true },
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const special = SPECIAL_COLLECTIONS[slug];
  if (special) {
    return { title: special.name, description: special.description };
  }
  const categories = listCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return { title: 'Collection Not Found' };
  return {
    title: `${cat.name} Collection`,
    description: cat.description,
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = listCategories();
  const special = SPECIAL_COLLECTIONS[slug];
  const matchedCat = categories.find((c) => c.slug === slug);

  if (!special && !matchedCat) {
    notFound();
  }

  const title = special ? special.name : matchedCat!.name;
  const eyebrow = special ? special.eyebrow : 'Curated Collection';
  const description = special ? special.description : matchedCat!.description;
  const bannerImage = special
    ? special.image
    : matchedCat!.image || '/images/hero-multi-category.jpg';
  const bgClass = special
    ? special.bgClass
    : slug === 'gift-hampers' || slug === 'personalised-gifts'
      ? 'bg-blush-pink'
      : slug === 'anime' || slug === 'earrings' || slug === 'rings' || slug === 'newly-launched'
        ? 'bg-soft-lavender'
        : 'bg-soft-beige';

  let products = special
    ? listProducts({
        bestseller: special.filter.bestseller,
        newArrival: special.filter.newArrival,
        personalisable: special.filter.personalisable,
        category: special.filter.category,
        sort: slug === 'new-arrivals' ? 'newest' : 'featured',
      })
    : listProducts({ category: slug, sort: 'featured' });

  if (special?.filter.keyword) {
    const kw = special.filter.keyword;
    const re = kw === 'ring' ? /\brings?\b/i : new RegExp(`\\b${kw}s?\\b`, 'i');
    products = products.filter(
      (p) => re.test(p.name) || re.test(p.slug.replace(/-/g, ' '))
    );
  }

  return (
    <StoreShell>
      <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface-variant"
        >
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-primary">
            Shop All
          </Link>
          <span>/</span>
          <span className="text-on-surface">{title}</span>
        </nav>

        {/* Editorial Collection Hero Banner */}
        <section
          className={`${bgClass} border border-outline-variant rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center`}
        >
          <div className="lg:col-span-7 p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
            <p className="font-label text-label-md text-primary uppercase tracking-wider">
              {eyebrow}
            </p>
            <h1 className="font-headline text-display-md-mobile lg:text-display-md text-on-surface">
              {title}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
              {description}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/collections/${c.slug}`}
                  className={`px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
                    c.slug === slug
                      ? 'bg-deep-brown text-pure-white border-deep-brown'
                      : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary'
                  }`}
                >
                  {c.name}
                </Link>
              ))}
              <Link
                href="/collections/new-arrivals"
                className={`px-3 py-1 rounded-full font-label text-label-sm border transition-colors ${
                  slug === 'new-arrivals'
                    ? 'bg-deep-brown text-pure-white border-deep-brown'
                    : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary'
                }`}
              >
                New Arrivals
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 h-64 lg:h-80 overflow-hidden bg-soft-beige border-t lg:border-t-0 lg:border-l border-outline-variant">
            <img
              src={bannerImage}
              alt={`${title} boutique showcase`}
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        <CollectionViewClient products={products} />
      </div>
    </StoreShell>
  );
}
