import type { Metadata } from 'next';
import { StoreShell } from '@/components/store/StoreShell';
import { TrackOrderClient } from '@/components/store/TrackOrderClient';
import { getStoreSettings } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Track Your Order',
  description: 'Check real-time SN STORE order status, packing updates, and courier tracking across India.',
};

export default function TrackOrderPage() {
  const settings = getStoreSettings();
  return (
    <StoreShell>
      <TrackOrderClient
        whatsappNumber={settings.whatsappNumber}
        whatsappSupportMessage={settings.whatsappSupportMessage}
      />
    </StoreShell>
  );
}
