import type { Metadata } from 'next';
import Link from 'next/link';
import { StoreShell } from '@/components/store/StoreShell';
import { getSiteContent } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Discover the story behind SN STORE — a modern destination for anime collectibles, character merch, stylish jewellery, accessories and personalised gift hampers.',
};

export default function AboutPage() {
  const siteContent = getSiteContent();

  return (
    <StoreShell>
      <div className="max-w-5xl mx-auto px-gutter-md lg:px-gutter-lg py-section-sm lg:py-section-md flex flex-col gap-section-md">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <p className="font-label text-label-md text-primary uppercase tracking-wider">
              About SN STORE
            </p>
            <h1 className="font-headline text-display-md-mobile lg:text-display-md text-on-surface">
              Discover Things You&apos;ll Love.
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant">
              {siteContent.atelierStory.paragraph1}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {siteContent.atelierStory.paragraph2}
            </p>
          </div>
          <div className="lg:col-span-6">
            <img
              src={siteContent.atelierStory.image}
              alt="SN STORE Indian boutique packing studio"
              className="w-full aspect-[4/3] object-cover rounded-md border border-outline-variant bg-soft-beige"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {[
            {
              title: 'Multi-Category Curations',
              desc: 'From anime figurines and desk standees to everyday anti-tarnish jewellery and pastel accessories, everything is curated under one store.',
              bg: 'bg-blush-pink',
            },
            {
              title: 'Ribboned Keepsake Packaging',
              desc: 'Every order—whether an enamel pin set, necklace, or luxury gift hamper—arrives packed cleanly in reusable keepsake presentation.',
              bg: 'bg-soft-lavender',
            },
            {
              title: 'Personalised Greeting Cards',
              desc: 'Personalise any order or custom gift hamper with a complimentary message card printed or hand-lettered in our studio.',
              bg: 'bg-soft-beige',
            },
          ].map((card) => (
            <article
              key={card.title}
              className={`${card.bg} border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm`}
            >
              <h2 className="font-headline text-headline-sm text-on-surface">{card.title}</h2>
              <p className="font-body text-body-md text-on-surface-variant">{card.desc}</p>
            </article>
          ))}
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">
            Build Your Own Gift Hamper
          </h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-xl">
            Combine anime collectibles, character merch, stylish jewellery, accessories, and a
            personal message inside our Gift Hamper Studio.
          </p>
          <div className="flex flex-wrap gap-gutter-md justify-center">
            <Link
              href="/build-gift-hamper"
              className="px-6 py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg hover:bg-primary"
            >
              Build Your Gift Hamper
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 rounded-sm border border-deep-brown text-on-surface font-label text-label-lg hover:bg-blush-pink"
            >
              Browse Shop All
            </Link>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant pt-2">
            Seller: SN STORE ([Proprietor / Entity Placeholder]) · Studio 14, Kala Ghoda Lane,
            Fort, Mumbai 400001 · Grievance Support: snstore590@gmail.com
          </p>
        </section>
      </div>
    </StoreShell>
  );
}
