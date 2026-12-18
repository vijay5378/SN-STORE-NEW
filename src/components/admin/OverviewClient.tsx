'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Download, Plus } from 'lucide-react';
import { formatINR } from '@/lib/format';
import type { AnalyticsRange, DashboardAnalytics } from '@/lib/repo/admin';

const RANGES: { key: AnalyticsRange; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'all', label: 'All Time' },
];

export function OverviewClient({ initialData }: { initialData: DashboardAnalytics }) {
  const [data, setData] = useState<DashboardAnalytics>(initialData);
  const [loading, setLoading] = useState(false);
  const [restockingId, setRestockingId] = useState<number | null>(null);

  async function selectRange(range: AnalyticsRange) {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${range}`);
      if (res.ok) {
        const next = (await res.json()) as DashboardAnalytics;
        setData(next);
      }
    } finally {
      setLoading(false);
    }
  }

  async function quickRestock(productId: number, currentStock: number) {
    setRestockingId(productId);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: currentStock + 10 }),
      });
      if (res.ok) {
        await selectRange(data.range);
      }
    } finally {
      setRestockingId(null);
    }
  }

  // Compute SVG polyline coordinates safely
  const series = data.revenueSeries;
  const maxRev = Math.max(100, ...series.map((s) => s.revenue));
  const width = 600;
  const height = 160;
  const padX = 24;
  const padY = 20;
  const points = series.map((pt, i) => {
    const x =
      series.length <= 1
        ? width / 2
        : padX + (i / (series.length - 1)) * (width - padX * 2);
    const y = height - padY - (pt.revenue / maxRev) * (height - padY * 2);
    return { x, y, ...pt };
  });
  const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Dashboard Overview</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            SN STORE Boutique Operations · Live SQLite Analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex flex-wrap rounded-sm border border-outline-variant bg-surface-container-lowest p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                disabled={loading}
                onClick={() => selectRange(r.key)}
                className={`px-2.5 py-1 rounded-sm font-label text-label-md transition-colors ${
                  data.range === r.key
                    ? 'bg-deep-brown text-pure-white'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md hover:bg-deep-brown"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </header>

      {/* 8 KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">Total Revenue</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {formatINR(data.kpis.totalRevenue)}
          </p>
          <p className="font-body text-body-sm text-success">Active non-cancelled orders</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">Total Orders</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {data.kpis.totalOrders}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">In selected range</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">
            Total Customers
          </p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {data.kpis.totalCustomers}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">Registered profiles</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">Total Products</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {data.kpis.totalProducts}
          </p>
          <p className="font-body text-body-sm text-primary">Active SKUs</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">Pending Orders</p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {data.kpis.pendingOrders}
          </p>
          <p className="font-body text-body-sm text-warning">Awaiting dispatch</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">
            Completed Orders
          </p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {data.kpis.completedOrders}
          </p>
          <p className="font-body text-body-sm text-success">Delivered cleanly</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">
            Low Stock Products
          </p>
          <p className="font-headline text-headline-md text-error tabular-nums mt-1">
            {data.kpis.lowStockProductsCount}
          </p>
          <p className="font-body text-body-sm text-error">Needs restock</p>
        </article>
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-md text-on-surface-variant uppercase">
            Avg. Order Value
          </p>
          <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
            {formatINR(data.kpis.avgOrderValue)}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">Hampers lift AOV</p>
        </article>
      </section>

      {/* Revenue Chart & Low Stock Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-md">
            <h2 className="font-title text-title-md text-on-surface">
              Revenue Trend (INR · {RANGES.find((r) => r.key === data.range)?.label})
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-blush-pink text-on-primary-container font-label text-label-sm">
              Live Database Series
            </span>
          </div>

          <svg viewBox="0 0 600 180" className="w-full h-48" role="img" aria-label="Revenue trend chart">
            <line x1="0" y1="140" x2="600" y2="140" stroke="#E2D5CE" strokeWidth="1" />
            <line
              x1="0"
              y1="80"
              x2="600"
              y2="80"
              stroke="#E2D5CE"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <line
              x1="0"
              y1="20"
              x2="600"
              y2="20"
              stroke="#E2D5CE"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {points.length > 1 && (
              <path d={pathD} fill="none" stroke="#874C65" strokeWidth="3" strokeLinecap="round" />
            )}
            {points.map((pt, idx) => (
              <g key={pt.label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={idx === points.length - 1 ? 5 : 4}
                  fill={pt.revenue > 0 ? '#874C65' : '#C99A83'}
                >
                  <title>{`${pt.label}: ${formatINR(pt.revenue)} (${pt.orders} orders)`}</title>
                </circle>
                {(points.length <= 7 || idx % 2 === 0) && (
                  <text
                    x={pt.x}
                    y="168"
                    textAnchor="middle"
                    fill="#6A5A61"
                    fontSize="10"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>

        <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between">
          <div>
            <h2 className="font-title text-title-md text-on-surface mb-gutter-md">
              Low-Stock Alerts
            </h2>
            {data.lowStockProducts.length === 0 ? (
              <p className="font-body text-body-sm text-success">
                All products are well stocked above threshold.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {data.lowStockProducts.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-sm ${
                      item.stock <= 3 ? 'bg-error-container' : 'bg-warning-container'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-sm font-medium text-on-surface truncate">
                        {item.name}
                      </p>
                      <p
                        className={`font-label text-label-sm ${
                          item.stock <= 3 ? 'text-error' : 'text-warning'
                        }`}
                      >
                        {item.stock} units left {item.isDemo ? '· Demo Inventory' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={restockingId === item.id}
                      onClick={() => quickRestock(item.id, item.stock)}
                      className="font-label text-label-md text-primary underline shrink-0"
                    >
                      {restockingId === item.id ? 'Updating...' : '+10 Restock'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            href="/admin/inventory"
            className="mt-gutter-md font-label text-label-md text-primary hover:underline"
          >
            Manage Full Inventory →
          </Link>
        </div>
      </section>

      {/* Recent Orders & Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
          <div className="p-gutter-md border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Recent Orders</h2>
            <a
              href="/api/admin/reports/export?type=orders"
              className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                    Order ID
                  </th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                    Customer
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
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-surface-container-low/50">
                    <td className="px-gutter-md py-3 font-medium tabular-nums">
                      <Link href="/admin/orders" className="text-primary hover:underline">
                        #{o.order_number}
                      </Link>
                    </td>
                    <td className="px-gutter-md py-3">{o.customer_name}</td>
                    <td className="px-gutter-md py-3 uppercase">{o.payment_method}</td>
                    <td className="px-gutter-md py-3 tabular-nums">{formatINR(o.total)}</td>
                    <td className="px-gutter-md py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-label text-label-sm capitalize ${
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
          <div className="p-gutter-md border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Revenue by Category</h2>
            <Link href="/admin/reports" className="font-label text-label-md text-primary hover:underline">
              Full Report
            </Link>
          </div>
          <div className="divide-y divide-outline-variant">
            {data.categorySales.map((cat) => (
              <div key={cat.category} className="p-gutter-md flex items-center justify-between">
                <div>
                  <p className="font-body text-body-sm font-medium text-on-surface">
                    {cat.category}
                  </p>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {cat.units} units ordered
                  </p>
                </div>
                <span className="font-title text-body-md font-semibold tabular-nums">
                  {formatINR(cat.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
