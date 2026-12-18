'use client';

import React, { useState } from 'react';
import { ShieldCheck, Star, Trash2 } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import type { Review, SupportMessage } from '@/lib/types';

export function SupportAdminClient({
  initialMessages,
  initialReviews,
}: {
  initialMessages: SupportMessage[];
  initialReviews: Review[];
}) {
  const [messages, setMessages] = useState<SupportMessage[]>(initialMessages);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  async function refresh() {
    const res = await fetch('/api/admin/support');
    if (res.ok) {
      const data = (await res.json()) as { messages: SupportMessage[]; reviews: Review[] };
      setMessages(data.messages);
      setReviews(data.reviews);
    }
  }

  async function updateMessage(id: number, status: SupportMessage['status'], reply: string) {
    await fetch('/api/admin/support', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'message', id, status, adminReply: reply }),
    });
    await refresh();
  }

  async function toggleReview(id: number, isApproved: boolean) {
    await fetch('/api/admin/support', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'review', id, isApproved }),
    });
    await refresh();
  }

  async function removeReview(id: number) {
    if (!window.confirm('Delete this review permanently?')) return;
    await fetch(`/api/admin/support?reviewId=${id}`, { method: 'DELETE' });
    await refresh();
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      <header className="pb-gutter-md border-b border-outline-variant">
        <h1 className="font-headline text-headline-md text-on-surface">
          Customer Support &amp; Review Moderation
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant">
          Respond to studio inquiries from /contact and moderate customer product reviews.
        </p>
      </header>

      {/* Support Inquiries */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm">Customer Inquiries ({messages.length})</h2>
        <div className="grid grid-cols-1 gap-gutter-md">
          {messages.map((m) => (
            <article
              key={m.id}
              className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-on-surface">{m.subject}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {m.name} ({m.email}
                    {m.phone ? ` · ${m.phone}` : ''})
                    {m.order_number ? ` · Order #${m.order_number}` : ''} ·{' '}
                    {formatDateTime(m.created_at)}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-sm capitalize ${
                    m.status === 'resolved'
                      ? 'bg-success-container text-success'
                      : m.status === 'in_progress'
                        ? 'bg-warning-container text-warning'
                        : 'bg-blush-pink text-on-primary-container'
                  }`}
                >
                  {m.status.replace('_', ' ')}
                </span>
              </div>

              <p className="font-body text-body-md text-on-surface bg-surface-container-low p-3 rounded-sm">
                {m.message}
              </p>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={replyDrafts[m.id] ?? m.admin_reply}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [m.id]: e.target.value })}
                  placeholder="Internal note or reply summary..."
                  className="flex-1 rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateMessage(m.id, 'resolved', replyDrafts[m.id] ?? m.admin_reply)
                  }
                  className="px-4 py-2 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-sm"
                >
                  Mark Resolved
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm">Product Reviews ({reviews.length})</h2>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-gutter-md flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1 min-w-[240px]">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-body-sm text-primary">{rev.product_name}</span>
                  <span className="inline-flex items-center gap-0.5 text-rose-gold text-xs">
                    {rev.rating} <Star className="w-3.5 h-3.5 fill-rose-gold" />
                  </span>
                  {rev.is_verified_purchase && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-success font-label text-label-sm">
                      <ShieldCheck className="w-3 h-3" /> Verified ({rev.order_number})
                    </span>
                  )}
                </div>
                {rev.title && <p className="font-medium text-body-sm mt-1">{rev.title}</p>}
                <p className="font-body text-body-sm text-on-surface-variant">{rev.comment}</p>
                <p className="font-label text-label-sm text-on-surface-variant mt-1">
                  — {rev.customer_name} {rev.customer_city ? `(${rev.customer_city})` : ''}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleReview(rev.id, !rev.is_approved)}
                  className={`px-3 py-1 rounded-sm border font-label text-label-sm ${
                    rev.is_approved
                      ? 'border-outline-variant bg-success-container text-success'
                      : 'border-outline-variant bg-surface text-on-surface-variant'
                  }`}
                >
                  {rev.is_approved ? 'Published' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => removeReview(rev.id)}
                  className="p-1.5 rounded-sm border border-outline-variant hover:bg-error-container hover:text-error"
                  aria-label="Delete review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
