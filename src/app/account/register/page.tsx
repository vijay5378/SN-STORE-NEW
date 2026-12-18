import type { Metadata } from 'next';
import { CustomerAuthClient } from '@/components/store/CustomerAuthClient';
import { StoreShell } from '@/components/store/StoreShell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create your SN STORE customer account to view orders and tracking details.',
};

export default function CustomerRegisterPage() {
  return (
    <StoreShell>
      <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-section-sm">
        <CustomerAuthClient mode="register" />
      </div>
    </StoreShell>
  );
}
