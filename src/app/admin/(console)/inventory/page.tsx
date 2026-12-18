import { InventoryAdminClient } from '@/components/admin/InventoryAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  await requireAdminPage('products');
  const products = listProducts({ includeInactive: true, sort: 'featured' });
  return <InventoryAdminClient initialProducts={products} />;
}
