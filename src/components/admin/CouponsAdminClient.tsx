'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatINR } from '@/lib/format';
import type { Coupon } from '@/lib/types';

export function CouponsAdminClient({ initialCoupons }: { initialCoupons: Coupon[] }) {
  const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrder, setMinOrder] = useState('699');
  const [maxDiscount, setMaxDiscount] = useState('500');
  const [usageLimit, setUsageLimit] = useState('100');
  const [error, setError] = useState('');

  async function refresh() {
    const res = await fetch('/api/admin/coupons');
    if (res.ok) {
      const data = (await res.json()) as { coupons: Coupon[] };
      setCoupons(data.coupons);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        description,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_amount: Number(minOrder || 0),
        max_discount_amount: maxDiscount ? Number(maxDiscount) : null,
        usage_limit: usageLimit ? Number(usageLimit) : null,
        is_active: true,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not create coupon.');
      return;
    }
    setCode('');
    setDescription('');
    await refresh();
  }

  async function toggleActive(c: Coupon) {
    await fetch(`/api/admin/coupons/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !c.is_active }),
    });
    await refresh();
  }

  async function handleDelete(c: Coupon) {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
    await refresh();
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="pb-gutter-md border-b border-outline-variant">
        <h1 className="font-headline text-headline-md text-on-surface">Coupons &amp; Discounts</h1>
        <p className="font-body text-body-sm text-on-surface-variant">
          Create percentage or flat INR promo codes validated server-side at checkout.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-sm">New Promo Code</h2>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Code *</span>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. DIWALI20"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md uppercase"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Description</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="20% off festive hampers"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Discount Type</span>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
              >
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Flat INR (₹)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Value *</span>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-gutter-xs">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Min Order</span>
              <input
                type="number"
                min={0}
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                className="rounded-sm border border-outline-variant bg-surface px-2.5 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Max Cap</span>
              <input
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                className="rounded-sm border border-outline-variant bg-surface px-2.5 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Max Uses</span>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                className="rounded-sm border border-outline-variant bg-surface px-2.5 py-2 text-body-sm"
              />
            </label>
          </div>
          {error && <p className="text-body-sm text-error">{error}</p>}
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </form>

        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                    Code
                  </th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                    Discount
                  </th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                    Usage
                  </th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                    Status
                  </th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="px-gutter-md py-3">
                      <p className="font-semibold text-primary">{c.code}</p>
                      <p className="text-on-surface-variant">{c.description}</p>
                    </td>
                    <td className="px-gutter-md py-3 tabular-nums">
                      {c.discount_type === 'percent'
                        ? `${c.discount_value}%`
                        : formatINR(c.discount_value)}{' '}
                      <span className="text-on-surface-variant">
                        (Min {formatINR(c.min_order_amount)})
                      </span>
                    </td>
                    <td className="px-gutter-md py-3 tabular-nums">
                      {c.used_count} / {c.usage_limit ?? '∞'}
                    </td>
                    <td className="px-gutter-md py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          c.is_active
                            ? 'bg-success-container text-success'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="px-gutter-md py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        aria-label={`Delete ${c.code}`}
                        className="p-1.5 rounded-sm border border-outline-variant hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
