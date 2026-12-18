import { ProductsAdminClient } from '@/components/admin/ProductsAdminClient';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { listCategories, listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requireAdminPage('products');
  const products = listProducts({ includeInactive: true, sort: 'newest' });
  const categories = listCategories({ includeHidden: true });

  return <ProductsAdminClient initialProducts={products} categories={categories} />;
}
