import { CustomersAdminClient } from '@/components/admin/CustomersAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listCustomers } from '@/lib/repo/admin';

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  await requireAdminPage('customers');
  const customers = listCustomers();
  return <CustomersAdminClient initialCustomers={customers} />;
}
