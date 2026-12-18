import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { deleteProduct, updateProduct, type ProductInput } from '@/lib/repo/admin';
import { getProductById } from '@/lib/repo/catalog';
import { getClientIp, logSecurityEvent, verifyCsrfOrigin } from '@/lib/security';
import { deleteProductFromSupabase, syncProductToSupabase } from '@/lib/supabase-sync';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('products');
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }
    const body = (await req.json()) as Partial<ProductInput>;
    updateProduct(numId, body);
    const updated = getProductById(numId);
    if (updated) {
      void syncProductToSupabase(updated, updated.category_slug);
    }
    logSecurityEvent({
      eventType: 'product_updated',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: `product:${numId}`,
      status: 'success',
    });
    return NextResponse.json({ product: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update product.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('products');
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }
    const existing = getProductById(numId);
    deleteProduct(numId);
    if (existing) {
      void deleteProductFromSupabase(existing.slug);
    }
    logSecurityEvent({
      eventType: 'product_deleted',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: `product:${numId}`,
      status: 'success',
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to delete product.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
