import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, PackageCheck } from 'lucide-react';
import { OrderVerificationGate } from '@/components/store/OrderVerificationGate';
import { OrderWhatsAppSupportButton } from '@/components/store/OrderWhatsAppSupportButton';
import { PrintOrderButton } from '@/components/store/PrintOrderButton';
import { StoreShell } from '@/components/store/StoreShell';
import {
  getAdminSession,
  getCustomerSession,
  ORDER_ACCESS_COOKIE_NAME,
  verifyOrderReceiptToken,
} from '@/lib/auth';
import { formatDateTime, formatINR, getCardThumbnailSrc } from '@/lib/format';
import { getStoreSettings } from '@/lib/repo/catalog';
import { getOrderByNumber } from '@/lib/repo/orders';
import type { OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order Confirmation & Tracking',
};

const TIMELINE_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: '1. Order Placed' },
  { key: 'confirmed', label: '2. Confirmed' },
  { key: 'processing', label: '3. Processing' },
  { key: 'shipped', label: '4. Shipped' },
  { key: 'out_for_delivery', label: '5. Out for Delivery' },
  { key: 'delivered', label: '6. Delivered' },
];

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = getOrderByNumber(orderNumber);
  if (!order) {
    notFound();
  }

  const cookieStore = await cookies();
  const receiptToken = cookieStore.get(ORDER_ACCESS_COOKIE_NAME)?.value;
  const [adminSession, customerSession] = await Promise.all([
    getAdminSession(),
    getCustomerSession(),
  ]);

  const isAuthorizedCustomer =
    Boolean(customerSession) &&
    (order.customer_id === customerSession!.customerId ||
      (Boolean(order.customer_email) &&
        order.customer_email.toLowerCase() === customerSession!.email.toLowerCase()));

  const isAuthorized =
    Boolean(adminSession) ||
    isAuthorizedCustomer ||
    verifyOrderReceiptToken(receiptToken, order.order_number);

  if (!isAuthorized) {
    return (
      <StoreShell>
        <OrderVerificationGate orderNumber={order.order_number} />
      </StoreShell>
    );
  }

  const settings = getStoreSettings();
  const normalizedStageStatus: OrderStatus =
    order.status === 'new' || order.status === 'order_placed'
      ? 'pending'
      : order.status === 'packed'
        ? 'processing'
        : order.status;
  const activeIdx = TIMELINE_STEPS.findIndex((s) => s.key === normalizedStageStatus);
  const isCancelled = order.status === 'cancelled';
  const isReturned = order.status === 'returned';

  return (
    <StoreShell>
      <div className="max-w-4xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Hero Confirmation Banner */}
        <div className="bg-blush-pink border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <div className="w-14 h-14 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-success">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="font-label text-label-md text-primary uppercase">
            {isCancelled
              ? `Order Cancelled · #${order.order_number}`
              : isReturned
                ? `Order Returned · #${order.order_number}`
                : `Order Recorded · #${order.order_number}`}
          </p>
          <h1 className="font-headline text-headline-md lg:text-headline-lg text-on-primary-container">
            {isCancelled
              ? `Order #${order.order_number} has been cancelled.`
              : isReturned
                ? `Order #${order.order_number} was marked returned.`
                : `Thank you, ${order.customer_name.split(' ')[0]}! We have received your order.`}
          </h1>
          <p className="font-body text-body-md text-on-primary-container max-w-xl">
            Estimated delivery: 3–5 business days to {order.locality ? `${order.locality}, ` : ''}
            {order.city} {order.pincode} · Payment Status:{' '}
            {order.payment_status === 'paid'
              ? 'Paid Online'
              : 'Payment Pending (Unpaid)'}{' '}
            · Total: {formatINR(order.total)}
          </p>
        </div>

        {/* Live Progress Timeline */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">Live Order Progress</h2>
              {order.tracking_number && (
                <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                  Courier: <span className="font-medium text-on-surface">{order.courier_name}</span> · Tracking:{' '}
                  <span className="font-medium text-primary tabular-nums">{order.tracking_number}</span>
                </p>
              )}
            </div>
            <PrintOrderButton />
          </div>

          {isCancelled || isReturned ? (
            <div className="p-gutter-md rounded-sm bg-error-container text-error font-body text-body-md">
              {isReturned
                ? 'This order was marked as returned and inventory was restored.'
                : 'This order was cancelled. Inventory has been restored.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-gutter-md">
              {TIMELINE_STEPS.map((step, idx) => {
                const completed = idx < activeIdx || order.status === 'delivered';
                const current = idx === activeIdx && order.status !== 'delivered';
                return (
                  <div
                    key={step.key}
                    className={`flex flex-col gap-1 border-t-4 pt-2 ${
                      completed
                        ? 'border-primary'
                        : current
                          ? 'border-rose-gold'
                          : 'border-outline-variant'
                    }`}
                  >
                    <p
                      className={`font-label text-label-md ${
                        completed
                          ? 'text-primary'
                          : current
                            ? 'text-on-surface font-semibold'
                            : 'text-on-surface-variant'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {completed ? 'Completed' : current ? 'In progress' : 'Pending'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {order.history && order.history.length > 0 && (
            <div className="mt-gutter-lg pt-gutter-md border-t border-outline-variant">
              <p className="font-label text-label-md text-on-surface-variant uppercase mb-2">
                Studio Activity Log
              </p>
              <ul className="flex flex-col gap-2">
                {order.history.map((h) => (
                  <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 font-body text-body-sm">
                    <span className="text-on-surface">
                      <span className="font-medium capitalize">{h.status}:</span> {h.note}
                    </span>
                    <span className="text-on-surface-variant tabular-nums">
                      {formatDateTime(h.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Items & Address Details */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg">
          <div className="md:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
            <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
              Items Ordered
            </h2>
            <div className="divide-y divide-outline-variant">
              {(order.items ?? []).map((item) => (
                <div key={item.id} className="py-3 flex gap-gutter-md">
                  <img
                    src={getCardThumbnailSrc(item.image || '/images/hero-multi-category.jpg')}
                    alt={item.name}
                    loading="lazy"
                    className="w-16 h-16 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-editorial text-editorial-md text-on-surface">{item.name}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {item.variant ? `${item.variant} · ` : ''}Qty: {item.quantity}
                    </p>
                    {item.custom_box && (
                      <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                        Contains: {item.custom_box.items.map((x) => x.name).join(', ')}
                      </p>
                    )}
                    {item.personalisation_note && (
                      <p className="font-body text-body-sm text-primary italic mt-0.5">
                        Note: &ldquo;{item.personalisation_note}&rdquo;
                      </p>
                    )}
                  </div>
                  <p className="font-title text-title-md tabular-nums">
                    {formatINR(item.line_total)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col gap-gutter-lg">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
              <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-sm">
                Delivery Address
              </h2>
              <p className="font-body text-body-md text-on-surface font-medium">
                {order.customer_name}
              </p>
              <p className="font-body text-body-sm text-on-surface-variant mt-1">
                {order.address_line1}
                {order.address_line2 ? `, ${order.address_line2}` : ''}
                {order.locality ? `, ${order.locality}` : ''}
                <br />
                {order.city}, {order.state} — {order.pincode}
              </p>
              {order.landmark && (
                <p className="font-body text-body-sm text-on-surface-variant">
                  Landmark: {order.landmark}
                </p>
              )}
              <p className="font-body text-body-sm text-on-surface mt-2">
                {order.customer_phone} · {order.customer_email}
              </p>
              {order.gift_message && (
                <div className="mt-3 p-3 rounded-sm bg-surface-container-low border border-outline-variant">
                  <p className="font-label text-label-sm text-primary uppercase">
                    Order Gift Message
                  </p>
                  <p className="font-editorial text-editorial-md italic text-on-surface mt-0.5">
                    &ldquo;{order.gift_message}&rdquo;
                  </p>
                </div>
              )}
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-1.5 font-body text-body-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="tabular-nums">{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Shipping</span>
                <span className={order.shipping_fee === 0 ? 'text-success' : 'tabular-nums'}>
                  {order.shipping_fee === 0 ? 'Free' : formatINR(order.shipping_fee)}
                </span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">
                    Discount ({order.coupon_code})
                  </span>
                  <span className="text-success tabular-nums">
                    -{formatINR(order.discount_amount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-outline-variant font-title text-title-lg">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(order.total)}</span>
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-gutter-md justify-center no-print">
          <Link
            href="/shop"
            className="px-gutter-lg py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg hover:bg-primary"
          >
            Continue Shopping
          </Link>
          <OrderWhatsAppSupportButton
            orderNumber={order.order_number}
            whatsappNumber={settings.whatsappNumber}
            supportMessage={settings.whatsappSupportMessage}
            label="WhatsApp Order Support"
            className="no-print px-gutter-lg py-3 font-label text-label-lg"
          />
          <Link
            href="/track-order"
            className="inline-flex items-center gap-2 px-gutter-lg py-3 rounded-sm border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low"
          >
            <PackageCheck className="w-4 h-4" />
            <span>Track Another Order</span>
          </Link>
        </div>
      </div>
    </StoreShell>
  );
}
