import { OverviewClient } from '@/components/admin/OverviewClient';
import { getDashboardAnalytics } from '@/lib/repo/admin';

export const dynamic = 'force-dynamic';

export default function AdminDashboardPage() {
  const initialData = getDashboardAnalytics('30d');
  return <OverviewClient initialData={initialData} />;
}
