import { CategoriesAdminClient } from '@/components/admin/CategoriesAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listCategories } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  await requireAdminPage('categories');
  const categories = listCategories({ includeHidden: true });
  return <CategoriesAdminClient initialCategories={categories} />;
}
