import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import {
  deleteReview,
  listAllReviews,
  listSupportMessages,
  toggleReviewApproval,
  updateSupportMessage,
} from '@/lib/repo/admin';

export async function GET() {
  const auth = await requireAdmin('support');
  if (auth.error) return auth.error;
  const messages = listSupportMessages();
  const reviews = listAllReviews();
  return NextResponse.json({ messages, reviews });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin('support');
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      type?: 'message' | 'review';
      id?: number;
      status?: 'open' | 'in_progress' | 'resolved';
      adminReply?: string;
      isApproved?: boolean;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'ID is required.' }, { status: 400 });
    }

    if (body.type === 'review') {
      toggleReviewApproval(body.id, Boolean(body.isApproved));
      return NextResponse.json({ updated: true });
    }

    updateSupportMessage(
      body.id,
      body.status || 'resolved',
      body.adminReply || ''
    );
    return NextResponse.json({ updated: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update support item.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin('support');
  if (auth.error) return auth.error;

  const id = Number(req.nextUrl.searchParams.get('reviewId'));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: 'Review ID required.' }, { status: 400 });
  }
  deleteReview(id);
  return NextResponse.json({ deleted: true });
}
