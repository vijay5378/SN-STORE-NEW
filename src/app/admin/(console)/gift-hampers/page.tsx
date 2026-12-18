import Link from 'next/link';
import { Gift } from 'lucide-react';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { formatDateTime, formatINR } from '@/lib/format';
import { listAdminOrders } from '@/lib/repo/admin';

export const dynamic = 'force-dynamic';

export default async function AdminGiftHampersPage() {
  await requireAdminPage('orders');
  const allOrders = listAdminOrders({ status: 'all' });

  const hamperOrders = allOrders.filter((ord) =>
    (ord.items || []).some((it) => it.item_type === 'custom_gift_box')
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider">
            Build Your Own Gift Hamper
          </p>
          <h1 className="font-headline text-headline-md text-on-surface">
            Custom Gift Hamper Requests
          </h1>
        </div>
        <Link
          href="/admin/orders"
          className="px-4 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest hover:border-primary font-label text-label-md text-on-surface"
        >
          Manage All Orders
        </Link>
      </div>

      {hamperOrders.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center">
          <Gift className="w-8 h-8 text-primary mx-auto mb-2" />
          <p className="font-title text-title-md text-on-surface">
            No custom Gift Hamper orders yet
          </p>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            When customers build a custom hamper in Build Your Own Gift Hamper, their selected items, packaging preference, and greeting card message appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-gutter-md">
          {hamperOrders.map((ord) => {
            const hamperItems = (ord.items || []).filter(
              (it) => it.item_type === 'custom_gift_box'
            );
            return (
              <div
                key={ord.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
                  <div>
                    <span className="font-label text-label-md text-primary">
                      #{ord.order_number}
                    </span>
                    <h2 className="font-title text-title-md text-on-surface">
                      {ord.customer_name} · {ord.customer_phone}
                    </h2>
                    <p className="text-body-xs text-on-surface-variant">
                      {ord.customer_email} · {formatDateTime(ord.created_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-title text-title-md text-on-surface tabular-nums">
                      {formatINR(ord.total)}
                    </p>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-blush-pink text-on-primary-container font-label text-label-sm capitalize">
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {hamperItems.map((hi) => (
                  <div key={hi.id} className="bg-surface rounded-sm p-3 border border-outline-variant/60 text-body-sm flex flex-col gap-1.5">
                    <p className="font-medium text-on-surface">
                      {hi.name} × {hi.quantity} ({formatINR(hi.line_total)})
                    </p>
                    {hi.custom_box && (
                      <>
                        <p className="text-on-surface-variant">
                          Hamper Style: <span className="text-on-surface">{hi.custom_box.boxName}</span> · Packaging: <span className="text-on-surface">{hi.custom_box.packagingName}</span>
                        </p>
                        <p className="text-on-surface-variant">
                          Selected Products:{' '}
                          <span className="text-on-surface">
                            {hi.custom_box.items.map((sub) => sub.name).join(', ')}
                          </span>
                        </p>
                        {(hi.custom_box.giftMessage || ord.gift_message) && (
                          <p className="italic text-primary">
                            &ldquo;{hi.custom_box.giftMessage || ord.gift_message}&rdquo;
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
