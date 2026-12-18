import { ContentAdminClient } from '@/components/admin/ContentAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { getSiteContent } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage() {
  await requireAdminPage('content');
  const content = getSiteContent();
  return <ContentAdminClient initialContent={content} />;
}
