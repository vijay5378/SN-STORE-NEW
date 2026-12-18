import { SettingsAdminClient } from '@/components/admin/SettingsAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { getRazorpayConfig } from '@/lib/razorpay';
import { listAdminUsers } from '@/lib/repo/admin';
import { getStoreSettings } from '@/lib/repo/catalog';
import { getSheetsSyncStatus } from '@/lib/sheets-sync';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdminPage('settings');
  const settings = getStoreSettings();
  const admins = listAdminUsers();
  const rzp = getRazorpayConfig();
  const sheetsStatus = getSheetsSyncStatus();

  return (
    <SettingsAdminClient
      initialSettings={settings}
      initialAdmins={admins}
      razorpayConfigured={rzp.configured}
      sheetsStatus={sheetsStatus}
    />
  );
}
