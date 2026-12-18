import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/store/CheckoutClient';
import { getRazorpayConfig } from '@/lib/razorpay';
import { getStoreSettings } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
};

export default function CheckoutPage() {
  const settings = getStoreSettings();
  const rzp = getRazorpayConfig();

  return <CheckoutClient settings={settings} razorpayConfigured={rzp.configured} />;
}
