import type { Metadata } from 'next';
import { GiftHamperStudioClient } from '@/components/store/GiftHamperStudioClient';
import { StoreShell } from '@/components/store/StoreShell';
import { getStoreSettings, listGiftBoxOptions, listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Build Your Own Gift Hamper',
  description:
    'Create a personalised gift hamper filled with your favourite products and special surprises — anime collectibles, jewellery, accessories, packaging & card.',
};

export default function BuildGiftHamperPage() {
  const options = listGiftBoxOptions();
  const products = listProducts({ giftBoxEligible: true, inStockOnly: true });
  const settings = getStoreSettings();

  return (
    <StoreShell>
      <GiftHamperStudioClient
        boxes={options.filter((o) => o.option_type === 'box')}
        extras={options.filter((o) => o.option_type === 'extra')}
        packaging={options.filter((o) => o.option_type === 'packaging')}
        products={products}
        freeShippingThreshold={settings.freeShippingThreshold}
      />
    </StoreShell>
  );
}
