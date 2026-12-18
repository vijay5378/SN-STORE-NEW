'use client';

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatDate, formatINR } from '@/lib/format';
import type { Customer } from '@/lib/types';

export function CustomersAdminClient({ initialCustomers }: { initialCustomers: Customer[] }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialCustomers;
    return initialCustomers.filter((c) =>
      `${c.name} ${c.email} ${c.phone} ${c.city} ${c.state}`.toLowerCase().includes(q)
    );
  }, [initialCustomers, search]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Customer Directory</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Track repeat customers, lifetime spend in INR, and delivery cities.
          </p>
        </div>
        <a
          href="/api/admin/reports/export?type=customers"
          className="px-4 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-blush-pink font-label text-label-md"
        >
          Export Customers CSV
        </a>
      </header>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-on-surface-variant" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, city..."
          className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest pl-9 pr-3 py-2 text-body-sm"
        />
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Customer
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Contact
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  City / State
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Orders
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Lifetime Spend
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Last Order
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/40">
                  <td className="px-gutter-md py-3 font-medium">{c.name}</td>
                  <td className="px-gutter-md py-3">
                    <p>{c.phone}</p>
                    <p className="text-on-surface-variant">{c.email}</p>
                  </td>
                  <td className="px-gutter-md py-3">
                    {c.city}
                    {c.state ? `, ${c.state}` : ''}
                  </td>
                  <td className="px-gutter-md py-3 tabular-nums">{c.total_orders}</td>
                  <td className="px-gutter-md py-3 tabular-nums font-medium">
                    {formatINR(c.total_spent)}
                  </td>
                  <td className="px-gutter-md py-3">{formatDate(c.last_order_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
