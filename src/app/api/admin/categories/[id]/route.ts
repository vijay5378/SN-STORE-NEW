import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { deleteCategory, updateCategory } from '@/lib/repo/admin';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('categories');
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    updateCategory(Number(id), body);
    return NextResponse.json({ updated: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update category.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('categories');
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    deleteCategory(Number(id));
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to delete category.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
