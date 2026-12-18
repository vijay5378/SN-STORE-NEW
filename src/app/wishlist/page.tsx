import type { Metadata } from 'next';
import { StoreShell } from '@/components/store/StoreShell';
import WishlistClient from '@/components/store/WishlistClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your Wishlist',
};

export default function WishlistPage() {
  return (
    <StoreShell>
      <WishlistClient />
    </StoreShell>
  );
}
