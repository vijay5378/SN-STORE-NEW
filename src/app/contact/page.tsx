import type { Metadata } from 'next';
import { ContactFormClient } from '@/components/store/ContactFormClient';
import { StoreShell } from '@/components/store/StoreShell';
import { getStoreSettings } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with SN STORE Mumbai studio for orders, bespoke gift hampers, and support.',
};

export default function ContactPage() {
  const settings = getStoreSettings();
  return (
    <StoreShell>
      <ContactFormClient
        supportEmail={settings.supportEmail}
        supportPhone={settings.supportPhone}
        supportHours={settings.supportHours}
        studioAddress={settings.studioAddress}
        instagramUsername={settings.instagramUsername}
        instagramUrl={settings.instagramUrl}
        whatsappNumber={settings.whatsappNumber}
        whatsappWelcomeMessage={settings.whatsappWelcomeMessage}
      />
    </StoreShell>
  );
}
