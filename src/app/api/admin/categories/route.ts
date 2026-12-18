import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { createCategory } from '@/lib/repo/admin';
import { listCategories } from '@/lib/repo/catalog';

export async function GET() {
  const auth = await requireAdmin('categories');
  if (auth.error) return auth.error;
  const categories = listCategories({ includeHidden: true });
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin('categories');
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      image?: string;
      starting_price?: number;
      sort_order?: number;
      is_visible?: boolean;
    };
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
    }
    const category = createCategory({
      name: body.name,
      description: body.description || '',
      image: body.image || '/images/hero-editorial.jpg',
      starting_price: Number(body.starting_price || 0),
      sort_order: Number(body.sort_order || 10),
      is_visible: body.is_visible !== false,
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create category.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
