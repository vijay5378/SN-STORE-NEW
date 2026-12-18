import { NextResponse } from 'next/server';
import {
  getSiteContent,
  getStoreSettings,
  listCategories,
  listProducts,
} from '@/lib/repo/catalog';

export async function GET() {
  try {
    const categories = listCategories();
    const bestsellers = listProducts({ bestseller: true, inStockOnly: false }).slice(0, 8);
    const newArrivals = listProducts({ newArrival: true, sort: 'newest' }).slice(0, 8);
    const siteContent = getSiteContent();
    const settings = getStoreSettings();
    return NextResponse.json({ categories, bestsellers, newArrivals, siteContent, settings });
  } catch (error) {
    console.error('GET /api/storefront error:', error);
    return NextResponse.json({ error: 'Failed to load storefront.' }, { status: 500 });
  }
}
