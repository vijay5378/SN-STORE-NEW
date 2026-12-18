import { CouponsAdminClient } from '@/components/admin/CouponsAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listCoupons } from '@/lib/repo/admin';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdminPage('coupons');
  const coupons = listCoupons();
  return <CouponsAdminClient initialCoupons={coupons} />;
}
