import type { Metadata } from 'next';
import { ShopCatalogueClient } from '@/components/store/ShopCatalogueClient';
import { StoreShell } from '@/components/store/StoreShell';
import { listCategories, listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop Anime Collectibles, Jewellery, Accessories & Gift Hampers',
  description:
    'Browse SN STORE’s curated anime figures, character merch, posters & room decor, stylish jewellery, accessories, gift hampers, and personalised keepsakes.',
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const products = listProducts({ sort: 'featured' });
  const categories = listCategories();

  const initialCategory = typeof sp.category === 'string' ? sp.category : 'all';
  const initialSearch = typeof sp.search === 'string' ? sp.search : '';
  const initialBestseller = sp.bestseller === '1';
  const initialNewArrival = sp.newArrival === '1';
  const initialPersonalisable = sp.personalisable === '1';

  return (
    <StoreShell>
      <ShopCatalogueClient
        initialProducts={products}
        categories={categories}
        initialCategory={initialCategory}
        initialSearch={initialSearch}
        initialBestseller={initialBestseller}
        initialNewArrival={initialNewArrival}
        initialPersonalisable={initialPersonalisable}
      />
    </StoreShell>
  );
}
