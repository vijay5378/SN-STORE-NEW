import { NextRequest, NextResponse } from 'next/server';
import {
  getProductBySlug,
  getProductReviews,
  getRelatedProducts,
  createReview,
} from '@/lib/repo/catalog';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = getProductBySlug(slug);
    if (!product || !product.is_active) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }
    const related = getRelatedProducts(product, 4);
    const reviews = getProductReviews(product.id);
    return NextResponse.json({ product, related, reviews });
  } catch (error) {
    console.error('GET /api/products/[slug] error:', error);
    return NextResponse.json({ error: 'Failed to load product.' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = getProductBySlug(slug);
    if (!product || !product.is_active) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }
    const body = (await req.json()) as {
      customerName?: string;
      customerCity?: string;
      orderNumber?: string;
      rating?: number;
      title?: string;
      comment?: string;
    };

    if (!body.customerName?.trim() || !body.comment?.trim()) {
      return NextResponse.json(
        { error: 'Please provide your name and review comment.' },
        { status: 400 }
      );
    }

    const review = createReview({
      productId: product.id,
      customerName: body.customerName,
      customerCity: body.customerCity,
      orderNumber: body.orderNumber,
      rating: Number(body.rating || 5),
      title: body.title,
      comment: body.comment,
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not submit review.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
