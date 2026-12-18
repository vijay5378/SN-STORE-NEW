import { NextRequest, NextResponse } from 'next/server';
import { listCategories, listProducts, getStoreSettings } from '@/lib/repo/catalog';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const search = sp.get('search') || undefined;
    const category = sp.get('category') || undefined;
    const minPrice = sp.get('minPrice') ? Number(sp.get('minPrice')) : undefined;
    const maxPrice = sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined;
    const bestseller = sp.get('bestseller') === '1';
    const newArrival = sp.get('newArrival') === '1';
    const personalisable = sp.get('personalisable') === '1';
    const inStockOnly = sp.get('inStock') === '1';
    const sort = (sp.get('sort') || 'featured') as
      | 'featured'
      | 'bestselling'
      | 'price-asc'
      | 'price-desc'
      | 'newest';

    const products = listProducts({
      search,
      category,
      minPrice,
      maxPrice,
      bestseller,
      newArrival,
      personalisable,
      inStockOnly,
      sort,
    });
    const categories = listCategories();
    const settings = getStoreSettings();

    return NextResponse.json({ products, categories, settings });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return NextResponse.json({ error: 'Failed to load products.' }, { status: 500 });
  }
}
