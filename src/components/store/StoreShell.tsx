import React from 'react';
import { getSiteContent, getStoreSettings } from '@/lib/repo/catalog';
import { CartDrawer } from './CartDrawer';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton';
import { QuickViewModal } from './QuickViewModal';
import { StoreFooter } from './StoreFooter';
import { StoreHeader } from './StoreHeader';
import { StoreSettingsSync } from './StoreSettingsSync';

export function StoreShell({ children }: { children: React.ReactNode }) {
  const siteContent = getSiteContent();
  const settings = getStoreSettings();

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <StoreSettingsSync
        freeShippingThreshold={settings.freeShippingThreshold}
        standardShippingFee={settings.standardShippingFee}
      />
      <StoreHeader
        announcement={siteContent.announcement}
        instagramUrl={settings.instagramUrl}
        instagramUsername={settings.instagramUsername}
      />
      <main className="flex-1">{children}</main>
      <StoreFooter settings={settings} />
      <CartDrawer />
      <QuickViewModal />
      <FloatingWhatsAppButton
        whatsappNumber={settings.whatsappNumber}
        whatsappWelcomeMessage={settings.whatsappWelcomeMessage}
        whatsappSupportMessage={settings.whatsappSupportMessage}
      />
    </div>
  );
}
