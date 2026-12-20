'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PackageSearch } from 'lucide-react';
import { OrderWhatsAppSupportButton } from '@/components/store/OrderWhatsAppSupportButton';
import { formatDateTime, formatINR } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';

const STAGES: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackOrderClient({
  whatsappNumber,
  whatsappSupportMessage,
}: {
  whatsappNumber: string;
  whatsappSupportMessage: string;
}) {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  async function lookupOrder(num: string, contactVal: string) {
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (contactVal.trim()) qs.set('contact', contactVal.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'No matching order found.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!orderNumber.trim()) return;
    lookupOrder(orderNumber, contact);
  }

  const normalizedStageStatus: OrderStatus | undefined =
    order?.status === 'new' || order?.status === 'order_placed'
      ? 'pending'
      : order?.status === 'packed'
        ? 'processing'
        : order?.status;
  const activeIdx = normalizedStageStatus
    ? STAGES.findIndex((s) => s.key === normalizedStageStatus)
    : -1;

  return (
    <div className="max-w-4xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <div className="text-center max-w-2xl mx-auto">
        <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
          Pan-India Dispatch Updates
        </p>
        <h1 className="font-headline text-headline-lg text-on-surface mb-2">Track Your Order</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Enter your SN STORE order number (for example, <span className="font-medium">SN-2049</span>{' '}
          or <span className="font-medium">SN-2048</span>) and email or phone number to check live
          packing and courier updates.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg grid grid-cols-1 sm:grid-cols-12 gap-gutter-md items-end"
      >
        <label className="sm:col-span-5 flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">Order Number *</span>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. SN-2049"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md uppercase focus:border-primary focus:outline-none"
          />
        </label>
        <label className="sm:col-span-4 flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">
            Registered Email or Mobile *
          </span>
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Verify phone or email"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-3 py-2.5 px-4 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-lg inline-flex items-center justify-center gap-2 transition-colors"
        >
          <PackageSearch className="w-4 h-4" />
          <span>{loading ? 'Searching...' : 'Track Order'}</span>
        </button>

        <p className="sm:col-span-12 font-body text-body-xs text-on-surface-variant pt-1">
          For your privacy, order tracking requires both your order number and the email or mobile number used at checkout.
        </p>
      </form>

      {error && (
        <div className="p-gutter-md rounded-md bg-error-container text-error font-body text-body-md text-center">
          {error}
        </div>
      )}

      {!order && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <p className="font-label text-label-md text-on-surface">Need help locating an order?</p>
            <p className="font-body text-body-sm text-on-surface-variant">
              Chat directly with our Studio Care team on WhatsApp for dispatch or tracking updates.
            </p>
          </div>
          <OrderWhatsAppSupportButton
            whatsappNumber={whatsappNumber}
            supportMessage={whatsappSupportMessage}
            label="WhatsApp Order Support"
          />
        </div>
      )}

      {order && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
            <div>
              <p className="font-label text-label-md text-primary uppercase">
                Order #{order.order_number}
              </p>
              <h2 className="font-headline text-headline-sm text-on-surface">
                {order.customer_name} · {order.city}, {order.pincode}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Placed {formatDateTime(order.created_at)} · Total {formatINR(order.total)} (
                {order.payment_status === 'paid' ? 'Paid' : 'Payment Pending'})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <OrderWhatsAppSupportButton
                orderNumber={order.order_number}
                whatsappNumber={whatsappNumber}
                supportMessage={whatsappSupportMessage}
                label={`WhatsApp Support (#${order.order_number})`}
              />
              <Link
                href={`/order/${order.order_number}`}
                className="px-4 py-2.5 rounded-sm border border-outline-variant font-label text-label-md hover:bg-blush-pink transition-colors duration-state-change"
              >
                Full Order Receipt
              </Link>
            </div>
          </div>

          {order.status === 'cancelled' || order.status === 'returned' ? (
            <div className="p-gutter-md rounded-sm bg-error-container text-error font-body text-body-md">
              {order.status === 'returned'
                ? 'This order was marked returned. Contact snstore590@gmail.com if you need assistance.'
                : 'This order was cancelled. Contact snstore590@gmail.com if you need assistance.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-gutter-md">
              {STAGES.map((stage, idx) => {
                const done = idx < activeIdx || order.status === 'delivered';
                const current = idx === activeIdx && order.status !== 'delivered';
                return (
                  <div
                    key={stage.key}
                    className={`border-t-4 pt-2 ${
                      done
                        ? 'border-primary'
                        : current
                          ? 'border-rose-gold'
                          : 'border-outline-variant'
                    }`}
                  >
                    <p className="font-label text-label-md text-on-surface">{stage.label}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {done ? 'Completed' : current ? 'Current stage' : 'Pending'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {order.tracking_number && (
            <div className="p-gutter-md rounded-sm bg-surface-container-low border border-outline-variant">
              <p className="font-body text-body-sm text-on-surface">
                Courier Partner: <strong>{order.courier_name || 'SN Express'}</strong> · Tracking
                AWB: <strong className="text-primary tabular-nums">{order.tracking_number}</strong>
              </p>
            </div>
          )}

          {order.history && order.history.length > 0 && (
            <div className="border-t border-outline-variant pt-gutter-md">
              <h3 className="font-label text-label-md uppercase text-on-surface-variant mb-2">
                Timeline Updates
              </h3>
              <ul className="flex flex-col gap-2">
                {order.history.map((h) => (
                  <li key={h.id} className="flex flex-wrap justify-between gap-2 text-body-sm">
                    <span>
                      <strong className="capitalize">{h.status}:</strong> {h.note}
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
      )}
    </div>
  );
}
