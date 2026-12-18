import { SupportAdminClient } from '@/components/admin/SupportAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listAllReviews, listSupportMessages } from '@/lib/repo/admin';

export const dynamic = 'force-dynamic';

export default async function AdminSupportPage() {
  await requireAdminPage('support');
  const messages = listSupportMessages();
  const reviews = listAllReviews();
  return <SupportAdminClient initialMessages={messages} initialReviews={reviews} />;
}
