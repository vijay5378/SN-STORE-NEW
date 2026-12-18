'use client';

import React, { useMemo, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { formatDateTime, formatINR } from '@/lib/format';
import type { Order, OrderStatus } from '@/lib/types';

const STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function OrdersAdminClient({ initialOrders }: { initialOrders: Order[] }) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);

  const [nextStatus, setNextStatus] = useState<OrderStatus>('confirmed');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_phone} ${o.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  function openOrder(o: Order) {
    setSelected(o);
    setNextStatus(o.status);
    setCourierName(o.courier_name);
    setTrackingNumber(o.tracking_number);
    setNote('');
  }

  async function handleUpdateOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          courierName,
          trackingNumber,
          note: note || `Updated to ${nextStatus}`,
        }),
      });
      const data = (await res.json()) as { order?: Order };
      if (res.ok && data.order) {
        setOrders((prev) => prev.map((o) => (o.id === data.order!.id ? data.order! : o)));
        setSelected(data.order);
        setNote('');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Order Management</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Inspect customer addresses, custom gift hamper notes, update fulfillment status &amp;
            AWB tracking.
          </p>
        </div>
        <a
          href="/api/admin/reports/export?type=orders"
          className="px-4 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-blush-pink font-label text-label-md"
        >
          Export Orders CSV
        </a>
      </header>

      <div className="flex flex-wrap items-center gap-gutter-md justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['all', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-full font-label text-label-sm capitalize border ${
                statusFilter === st
                  ? 'bg-deep-brown text-pure-white border-deep-brown'
                  : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:border-primary'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, customer, city..."
            className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest pl-9 pr-3 py-2 text-body-sm"
          />
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Order
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Customer
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Destination
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Payment
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Total
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Status
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase text-right">
                  Manage
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-surface-container-low/40">
                  <td className="px-gutter-md py-3 font-medium tabular-nums">
                    #{o.order_number}
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {formatDateTime(o.created_at)}
                    </p>
                  </td>
                  <td className="px-gutter-md py-3">
                    <p className="font-medium text-on-surface">{o.customer_name}</p>
                    <p className="text-on-surface-variant">{o.customer_phone}</p>
                  </td>
                  <td className="px-gutter-md py-3">
                    {o.city}, {o.pincode}
                  </td>
                  <td className="px-gutter-md py-3">
                    <span className="uppercase font-label text-label-sm">
                      {o.payment_method.replace('_', ' ')}
                    </span>
                    <p className="text-label-sm text-on-surface-variant capitalize">
                      {o.payment_status.replace('_', ' ')}
                    </p>
                  </td>
                  <td className="px-gutter-md py-3 tabular-nums font-medium">
                    {formatINR(o.total)}
                  </td>
                  <td className="px-gutter-md py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm capitalize ${
                        o.status === 'delivered'
                          ? 'bg-success-container text-success'
                          : o.status === 'shipped'
                            ? 'bg-soft-lavender text-on-tertiary'
                            : o.status === 'cancelled'
                              ? 'bg-error-container text-error'
                              : 'bg-blush-pink text-on-primary-container'
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="px-gutter-md py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-outline-variant hover:bg-blush-pink font-label text-label-sm"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Update</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Status Update Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-deep-brown/45 flex justify-end" role="dialog" aria-modal="true">
          <div className="absolute inset-0" onClick={() => setSelected(null)} aria-hidden="true" />
          <aside className="relative w-full max-w-xl bg-surface h-full overflow-y-auto p-gutter-lg border-l border-outline-variant shadow-atelier flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <h2 className="font-headline text-headline-sm">Order #{selected.order_number}</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {selected.customer_name} · {formatINR(selected.total)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Status Update Form */}
            <form
              onSubmit={handleUpdateOrder}
              className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
            >
              <h3 className="font-title text-title-md">Update Fulfillment Status</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Order Status</span>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm capitalize"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Courier Partner</span>
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. BlueDart / Delhivery"
                    className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-sm">Tracking / AWB Number</span>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. DLV9928412IN"
                    className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-sm">Customer Timeline Note</span>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Dispatched with blush ribbon box"
                    className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
              >
                {saving ? 'Updating...' : 'Save Order Update'}
              </button>
            </form>

            {/* Items & Gift Note */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
              <h3 className="font-title text-title-md mb-2">Items &amp; Personalisation</h3>
              <div className="divide-y divide-outline-variant">
                {(selected.items ?? []).map((item) => (
                  <div key={item.id} className="py-2.5 flex justify-between gap-2 text-body-sm">
                    <div>
                      <p className="font-medium text-on-surface">
                        {item.name} × {item.quantity}
                      </p>
                      {item.variant && (
                        <p className="text-on-surface-variant">{item.variant}</p>
                      )}
                      {item.custom_box && (
                        <p className="text-on-surface-variant">
                          Box contents: {item.custom_box.items.map((x) => x.name).join(', ')}
                        </p>
                      )}
                      {item.personalisation_note && (
                        <p className="text-primary italic">
                          Note: &ldquo;{item.personalisation_note}&rdquo;
                        </p>
                      )}
                    </div>
                    <span className="tabular-nums font-medium">{formatINR(item.line_total)}</span>
                  </div>
                ))}
              </div>
              {selected.gift_message && (
                <div className="mt-3 p-2.5 rounded-sm bg-blush-pink/50 border border-outline-variant text-body-sm">
                  <strong>Order Gift Card:</strong> &ldquo;{selected.gift_message}&rdquo;
                </div>
              )}
            </div>

            {/* Shipping Details */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md text-body-sm">
              <h3 className="font-title text-title-md mb-1">Delivery Address</h3>
              <p>
                {selected.address_line1}
                {selected.address_line2 ? `, ${selected.address_line2}` : ''}
                {selected.locality ? `, ${selected.locality}` : ''}
              </p>
              <p>
                {selected.city}, {selected.state} — {selected.pincode}
              </p>
              <p className="text-on-surface-variant mt-1">
                {selected.customer_phone} · {selected.customer_email}
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
