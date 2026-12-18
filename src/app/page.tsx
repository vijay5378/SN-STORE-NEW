import Link from 'next/link';
import { DEFAULT_INSTAGRAM_URL, DEFAULT_WHATSAPP_NUMBER } from '@/lib/social';
import { ArrowRight, ShieldCheck, Star } from 'lucide-react';
import { InstagramIcon } from '@/components/icons/SocialIcons';
import { NewsletterForm } from '@/components/store/NewsletterForm';
import { OurCategoriesGrid } from '@/components/store/OurCategoriesGrid';
import { ProductCard } from '@/components/store/ProductCard';
import { ScrollReveal } from '@/components/store/ScrollReveal';
import { StoreShell } from '@/components/store/StoreShell';
import { formatDate, formatINR } from '@/lib/format';
import {
  getSiteContent,
  getStoreSettings,
  listCategories,
  listProducts,
  listRecentVerifiedReviews,
} from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const siteContent = getSiteContent();
  const settings = getStoreSettings();
  const categories = listCategories();
  const allBestsellers = listProducts({ bestseller: true, sort: 'bestselling' });
  const minimalGold = allBestsellers.find((p) => p.slug === 'minimal-gold-pendant-necklace');
  const diverseBestsellers: typeof allBestsellers = [];
  const seenCats = new Set<string>();
  if (minimalGold) {
    diverseBestsellers.push(minimalGold);
    if (minimalGold.category_slug) seenCats.add(minimalGold.category_slug);
  }
  for (const p of allBestsellers) {
    if (diverseBestsellers.length >= 6) break;
    if (minimalGold && p.id === minimalGold.id) continue;
    const catKey = p.category_slug || String(p.category_id);
    if (!seenCats.has(catKey)) {
      seenCats.add(catKey);
      diverseBestsellers.push(p);
    }
  }
  for (const p of allBestsellers) {
    if (diverseBestsellers.length >= 6) break;
    if (!diverseBestsellers.some((x) => x.id === p.id)) {
      diverseBestsellers.push(p);
    }
  }
  const bestsellers = diverseBestsellers.slice(0, 6);
  const newArrivals = listProducts({ newArrival: true, sort: 'newest' }).slice(0, 4);
  const giftHampers = listProducts({ category: 'gift-hampers', sort: 'featured' }).slice(0, 4);
  const personalisedGifts = listProducts({ personalisable: true, sort: 'featured' }).slice(0, 4);
  const verifiedReviews = listRecentVerifiedReviews(3);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://favored-mintcream-tarsier-61.hostingersite.com';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'LocalBusiness', 'Store'],
        '@id': `${siteUrl}/#organization`,
        name: 'SN STORE',
        url: siteUrl,
        telephone: `+91${DEFAULT_WHATSAPP_NUMBER}`,
        email: 'snstore42@gmail.com',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'WZ-1607, Nangal Raya',
          addressLocality: 'New Delhi',
          postalCode: '110046',
          addressCountry: 'IN',
        },
        sameAs: [DEFAULT_INSTAGRAM_URL],
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: 'SN STORE',
        publisher: { '@id': `${siteUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/shop?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <StoreShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* 1. Editorial Hero Section */}
      <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-sm lg:py-section-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg animate-atelier-fade order-2 lg:order-1">
            <span className="inline-flex self-start px-3 py-1 rounded-full bg-blush-pink text-on-primary-container font-label text-label-md tracking-wide">
              {siteContent.hero.eyebrow}
            </span>
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface">
              {siteContent.hero.headline}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">
              {siteContent.hero.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Link
                href={siteContent.hero.primaryCtaHref}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary transition-colors duration-state-change font-label text-label-lg"
              >
                {siteContent.hero.primaryCtaText}
              </Link>
              <Link
                href={siteContent.hero.secondaryCtaHref}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-sm bg-surface-container-lowest text-on-surface border border-deep-brown hover:bg-blush-pink transition-colors duration-state-change font-label text-label-lg"
              >
                {siteContent.hero.secondaryCtaText}
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md border-t border-outline-variant">
              {siteContent.hero.highlights.map((h) => (
                <div key={h.title}>
                  <p className="font-editorial text-editorial-md text-on-surface">{h.title}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">{h.subtitle}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 animate-atelier-fade-delay order-1 lg:order-2">
            <Link
              href="/shop"
              className="block relative rounded-2xl overflow-hidden border border-outline-variant bg-soft-beige"
              aria-label="Shop SN STORE"
            >
              <img
                src="/images/hero-sn-store-banner.png"
                alt="SN STORE — Anime Collectibles, Jewellery, Accessories & Gift Hampers"
                className="w-full h-auto object-cover block"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. OUR CATEGORIES (Strict 3-column grid, 9 default + VIEW ALL toggle) */}
      <ScrollReveal>
        <OurCategoriesGrid />
      </ScrollReveal>

      {/* 3. Best Sellers (4-6 curated products across categories) */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-md">
          <div className="flex flex-col items-center text-center gap-2 mb-gutter-xl">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Best Sellers
            </h2>
            <Link
              href="/shop?bestseller=1"
              className="font-label text-label-md text-primary underline underline-offset-4 hover:text-deep-brown"
            >
              Shop All Best Sellers
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-md lg:gap-gutter-lg items-stretch">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 4. New Arrivals */}
      <ScrollReveal>
        <section className="bg-surface-container-low border-y border-outline-variant py-section-md">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
              <div>
                <p className="font-label text-label-md text-primary uppercase tracking-wider mb-gutter-xs">
                  Fresh From The Studio
                </p>
                <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                  New Arrivals
                </h2>
              </div>
              <Link
                href="/collections/new-arrivals"
                className="font-label text-label-lg text-on-surface underline underline-offset-4 hover:text-primary"
              >
                Explore All New Arrivals
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 5. Gift Hampers Collection */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-md">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <p className="font-label text-label-md text-primary uppercase tracking-wider mb-gutter-xs">
                Ready-to-Gift Keepsakes
              </p>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Gift Hampers Collection
              </h2>
            </div>
            <Link
              href="/collections/gift-hampers"
              className="font-label text-label-lg text-on-surface underline underline-offset-4 hover:text-primary"
            >
              View Gift Hampers
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
            {giftHampers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            <Link
              href="/build-gift-hamper"
              className="bg-blush-pink border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between hover:border-dusty-rose transition-colors"
            >
              <div>
                <p className="font-label text-label-md text-primary uppercase">Gift Hamper Studio</p>
                <h3 className="font-headline text-headline-sm text-on-primary-container mt-2">
                  Build Your Own Gift Hamper
                </h3>
                <p className="font-body text-body-sm text-on-primary-container mt-2">
                  Combine anime merch, jewellery, accessories, extras, packaging and a personal card.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-label text-label-lg text-deep-brown underline mt-4">
                <span>Start Building</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </div>
        </section>
      </ScrollReveal>

      {/* 6. Build Your Own Gift Hamper Feature Band */}
      <ScrollReveal>
        <section className="bg-blush-pink border-y border-outline-variant py-section-md">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6">
              <img
                src={siteContent.giftBoxBand.image}
                alt="Custom curated SN STORE gift hamper with satin ribbon"
                className="w-full aspect-[4/3] object-cover rounded-md border border-outline-variant bg-soft-beige"
              />
            </div>
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <span className="font-label text-label-md text-primary uppercase tracking-wider">
                {siteContent.giftBoxBand.eyebrow}
              </span>
              <h2 className="font-headline text-display-md-mobile lg:text-display-md text-on-primary-container">
                {siteContent.giftBoxBand.headline}
              </h2>
              <p className="font-body text-body-lg text-on-primary-container">
                {siteContent.giftBoxBand.description}
              </p>
              <div className="grid grid-cols-3 gap-gutter-sm sm:gap-gutter-md py-gutter-sm">
                <div className="bg-surface-container-lowest p-3 sm:p-gutter-md rounded-sm border border-outline-variant">
                  <p className="font-label text-label-md text-primary mb-1">Steps 1–2</p>
                  <p className="font-body text-body-sm text-on-surface">Hamper style &amp; products</p>
                </div>
                <div className="bg-surface-container-lowest p-3 sm:p-gutter-md rounded-sm border border-outline-variant">
                  <p className="font-label text-label-md text-primary mb-1">Steps 3–4</p>
                  <p className="font-body text-body-sm text-on-surface">Extras &amp; gift packaging</p>
                </div>
                <div className="bg-surface-container-lowest p-3 sm:p-gutter-md rounded-sm border border-outline-variant">
                  <p className="font-label text-label-md text-primary mb-1">Step 5</p>
                  <p className="font-body text-body-sm text-on-surface">Personal card &amp; preview</p>
                </div>
              </div>
              <div>
                <Link
                  href="/build-gift-hamper"
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary transition-colors duration-state-change font-label text-label-lg"
                >
                  <span>{siteContent.giftBoxBand.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 7. Personalised Gifts */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-md">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <p className="font-label text-label-md text-primary uppercase tracking-wider mb-gutter-xs">
                Engraved &amp; Handwritten
              </p>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Personalised Gifts
              </h2>
            </div>
            <Link
              href="/collections/personalised-gifts"
              className="font-label text-label-lg text-on-surface underline underline-offset-4 hover:text-primary"
            >
              Explore Personalised Gifts
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
            {personalisedGifts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 8. Brand Atelier Story */}
      <ScrollReveal>
        <section className="bg-soft-lavender border-y border-outline-variant py-section-md">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <p className="font-label text-label-md text-on-tertiary uppercase tracking-wider">
                {siteContent.atelierStory.eyebrow}
              </p>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-tertiary">
                {siteContent.atelierStory.headline}
              </h2>
              <p className="font-body text-body-lg text-on-tertiary">
                {siteContent.atelierStory.paragraph1}
              </p>
              <p className="font-body text-body-md text-on-tertiary">
                {siteContent.atelierStory.paragraph2}
              </p>
              <div className="pt-gutter-xs flex flex-wrap gap-gutter-md">
                <Link
                  href="/collections/new-arrivals"
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-sm bg-deep-brown text-pure-white hover:bg-primary transition-colors duration-state-change font-label text-label-lg"
                >
                  {siteContent.atelierStory.ctaText}
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-sm border border-deep-brown text-on-tertiary hover:bg-surface-container-lowest transition-colors duration-state-change font-label text-label-lg"
                >
                  Read Our Story
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <img
                src={siteContent.atelierStory.image}
                alt="SN STORE Indian boutique studio desk with velvet pouches and ribbons"
                className="w-full aspect-[4/3] object-cover rounded-md border border-outline-variant bg-soft-beige"
              />
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 9. Verified Customer Reviews */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-md">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <p className="font-label text-label-md text-primary uppercase tracking-wider mb-gutter-xs">
                Zero Pre-Filled Testimonials
              </p>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                Verified Customer Reviews
              </h2>
            </div>
            <Link
              href="/track-order"
              className="font-label text-label-lg text-on-surface underline underline-offset-4 hover:text-primary"
            >
              Track &amp; Review Your Delivery
            </Link>
          </div>

          {verifiedReviews.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
              <div className="lg:col-span-8 flex flex-col gap-2">
                <span className="inline-flex self-start items-center gap-1.5 px-3 py-1 rounded-full bg-blush-pink text-on-primary-container font-label text-label-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  <span>Authentic Reviews Only</span>
                </span>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Real Words Arrive After Real Deliveries
                </h3>
                <p className="font-body text-body-md text-on-surface-variant max-w-2xl">
                  SN STORE never fabricates star ratings or pre-fills demo product reviews. As soon
                  as an order is delivered and reviewed using its Order Number, genuine customer
                  feedback automatically appears here and on that product’s page.
                </p>
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <Link
                  href="/shop"
                  className="px-6 py-3 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md transition-colors"
                >
                  Explore First Pieces
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {verifiedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-0.5 text-rose-gold">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-rose-gold" />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-success font-label text-label-sm">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verified Delivery</span>
                      </span>
                    </div>
                    {rev.title && (
                      <h3 className="font-editorial text-editorial-md text-on-surface mb-1">
                        {rev.title}
                      </h3>
                    )}
                    <p className="font-body text-body-sm text-on-surface-variant">{rev.comment}</p>
                  </div>
                  <div className="pt-2 border-t border-outline-variant flex items-center justify-between text-label-sm text-on-surface-variant">
                    <span>
                      {rev.customer_name}
                      {rev.customer_city ? ` · ${rev.customer_city}` : ''}
                    </span>
                    {rev.product_slug && (
                      <Link
                        href={`/product/${rev.product_slug}`}
                        className="text-primary hover:underline"
                      >
                        {rev.product_name}
                      </Link>
                    )}
                    {!rev.product_slug && <span>{formatDate(rev.created_at)}</span>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* 10. Follow Us on Instagram & Curated Gallery */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg pb-section-md">
          <div className="text-center max-w-2xl mx-auto mb-gutter-xl flex flex-col items-center">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blush-pink text-on-primary-container hover:bg-primary hover:text-pure-white transition-colors duration-state-change font-label text-label-md tracking-wide mb-gutter-sm"
            >
              <InstagramIcon className="w-4 h-4" />
              <span>{settings.instagramUsername}</span>
            </a>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface mb-gutter-sm">
              Follow Us on Instagram
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Curated moments from our studio — anime collectibles, adjustable rings, stylish
              jewellery, and custom gift hampers.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
            {siteContent.gallery.images.map((item, idx) => (
              <a
                key={idx}
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.caption} — view on Instagram ${settings.instagramUsername}`}
                className="group relative aspect-square overflow-hidden rounded-sm border border-outline-variant bg-soft-beige block"
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-image-zoom ease-image-zoom"
                />
                <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-surface/90 text-on-surface flex items-center justify-center shadow-sm">
                  <InstagramIcon className="w-3.5 h-3.5" />
                </span>
                <div className="absolute inset-x-0 bottom-0 bg-deep-brown/75 text-warm-ivory px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity duration-state-change">
                  <p className="font-label text-label-md">{item.caption}</p>
                </div>
              </a>
            ))}
          </div>

          <div className="mt-gutter-xl flex justify-center">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-gutter-lg py-3 rounded-sm border border-deep-brown bg-surface-container-lowest text-on-surface hover:bg-blush-pink transition-colors duration-state-change font-label text-label-lg"
            >
              <InstagramIcon className="w-4 h-4" />
              <span>Follow {settings.instagramUsername} on Instagram</span>
            </a>
          </div>
        </section>
      </ScrollReveal>

      {/* 11. Newsletter Subscription */}
      <section className="bg-soft-beige border-t border-outline-variant py-section-sm">
        <div className="max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg text-center flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">
            Join the SN STORE Journal
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Early access to limited gift hampers, festive launches, and quiet notes from our studio.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </StoreShell>
  );
}
