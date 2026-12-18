import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { createProduct, type ProductInput } from '@/lib/repo/admin';
import { getClientIp, logSecurityEvent, verifyCsrfOrigin } from '@/lib/security';
import { syncProductToGoogleSheets } from '@/lib/sheets-sync';
import { syncProductToSupabase } from '@/lib/supabase-sync';
import { listCategories, listProducts } from '@/lib/repo/catalog';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('products');
  if (auth.error) return auth.error;

  const search = req.nextUrl.searchParams.get('search') || undefined;
  const category = req.nextUrl.searchParams.get('category') || undefined;
  const products = listProducts({ search, category, includeInactive: true, sort: 'newest' });
  const categories = listCategories({ includeHidden: true });
  return NextResponse.json({ products, categories });
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('products');
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as Partial<ProductInput>;
    if (!body.name?.trim() || !body.sku?.trim() || !body.category_id || !body.price) {
      return NextResponse.json(
        { error: 'Name, SKU, category, and price are required.' },
        { status: 400 }
      );
    }

    const product = createProduct({
      name: body.name,
      sku: body.sku,
      category_id: Number(body.category_id),
      price: Number(body.price),
      compare_at_price: body.compare_at_price ? Number(body.compare_at_price) : null,
      stock: Number(body.stock ?? 0),
      low_stock_threshold: Number(body.low_stock_threshold ?? 5),
      short_description: body.short_description || body.name,
      description: body.description || body.short_description || body.name,
      materials: body.materials || '',
      dimensions: body.dimensions || '',
      care_instructions: body.care_instructions || '',
      variants: body.variants ?? [],
      images: body.images && body.images.length > 0 ? body.images : ['/images/hero-editorial.jpg'],
      badge: body.badge || '',
      is_bestseller: Boolean(body.is_bestseller),
      is_new_arrival: Boolean(body.is_new_arrival),
      is_personalisable: Boolean(body.is_personalisable),
      is_gift_box_eligible: body.is_gift_box_eligible !== false,
      is_demo_inventory: Boolean(body.is_demo_inventory),
      is_active: body.is_active !== false,
    });

    syncProductToGoogleSheets(product);
    void syncProductToSupabase(product, product.category_slug);
    logSecurityEvent({
      eventType: 'product_created',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: product.sku,
      details: { name: product.name, price: product.price },
      status: 'success',
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create product.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
