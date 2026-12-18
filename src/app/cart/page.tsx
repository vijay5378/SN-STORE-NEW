import type { Metadata } from 'next';
import CartClient from '@/components/store/CartClient';
import { StoreShell } from '@/components/store/StoreShell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your Shopping Bag',
};

export default function CartPage() {
  return (
    <StoreShell>
      <CartClient />
    </StoreShell>
  );
}
