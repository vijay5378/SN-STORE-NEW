import { OrdersAdminClient } from '@/components/admin/OrdersAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listAdminOrders } from '@/lib/repo/admin';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  await requireAdminPage('orders');
  const orders = listAdminOrders();
  return <OrdersAdminClient initialOrders={orders} />;
}
