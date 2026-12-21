import { Download } from 'lucide-react';
import { requireAdminPage } from '@/lib/admin-page-guard';
import { formatINR } from '@/lib/format';
import { getDashboardAnalytics, listAdminOrders } from '@/lib/repo/admin';
import { listProducts } from '@/lib/repo/catalog';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  await requireAdminPage('reports');
  const analytics = getDashboardAnalytics('all');
  const orders = listAdminOrders();
  const topProducts = listProducts({ includeInactive: true, sort: 'bestselling' })
    .filter((p) => p.sales_count > 0)
    .slice(0, 6);

  const pendingPaymentOrders = orders.filter(
    (o) => o.payment_status !== 'paid' && o.status !== 'cancelled' && o.status !== 'returned'
  );
  const paidOrders = orders.filter(
    (o) => o.payment_status === 'paid' && o.status !== 'cancelled' && o.status !== 'returned'
  );
  const pendingTotal = pendingPaymentOrders.reduce((s, o) => s + o.total, 0);
  const paidTotal = paidOrders.reduce((s, o) => s + o.total, 0);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">
            Sales Reports &amp; CSV Exports
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Download UTF-8 Excel-ready CSV ledgers and inspect channel and category revenue.
          </p>
        </div>
      </header>

      {/* Download Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        {[
          {
            title: 'Sales & Orders Ledger CSV',
            desc: 'All orders with customer details, PIN codes, discounts, payment status, and gift messages.',
            href: '/api/admin/reports/export?type=orders',
          },
          {
            title: 'Product & Inventory CSV',
            desc: 'Complete SKU list with pricing, stock counts, sales units, and inventory flags.',
            href: '/api/admin/reports/export?type=products',
          },
          {
            title: 'Customers Directory CSV',
            desc: 'Customer contact list with total orders, lifetime INR spend, and city.',
            href: '/api/admin/reports/export?type=customers',
          },
        ].map((card) => (
          <article
            key={card.title}
            className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
          >
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">{card.title}</h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-1">{card.desc}</p>
            </div>
            <a
              href={card.href}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </a>
          </article>
        ))}
      </section>

      {/* Payment Split & Top Products */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md">Payment Channel Summary</h2>
          <div className="flex flex-col gap-3">
            <div className="p-3 rounded-sm bg-surface-container-low border border-outline-variant flex justify-between items-center">
              <div>
                <p className="font-medium">Payment Pending (Unpaid)</p>
                <p className="font-label text-label-sm text-on-surface-variant">
                  {pendingPaymentOrders.length} active orders
                </p>
              </div>
              <span className="font-title text-title-md tabular-nums">{formatINR(pendingTotal)}</span>
            </div>
            <div className="p-3 rounded-sm bg-surface-container-low border border-outline-variant flex justify-between items-center">
              <div>
                <p className="font-medium">Collected Online</p>
                <p className="font-label text-label-sm text-on-surface-variant">
                  {paidOrders.length} paid orders
                </p>
              </div>
              <span className="font-title text-title-md tabular-nums">
                {formatINR(paidTotal)}
              </span>
            </div>
            <div className="pt-2 border-t border-outline-variant flex justify-between items-center">
              <span className="font-label text-label-md text-on-surface-variant">
                All-Time Net Revenue
              </span>
              <span className="font-headline text-headline-sm text-primary tabular-nums">
                {formatINR(analytics.kpis.totalRevenue)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
          <div className="p-gutter-md border-b border-outline-variant">
            <h2 className="font-title text-title-md">Top Selling Pieces</h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {topProducts.length === 0 ? (
              <p className="p-gutter-md font-body text-body-sm text-on-surface-variant">
                No sales recorded yet. Top selling pieces will appear here once real orders are placed.
              </p>
            ) : (
              topProducts.map((p) => (
                <div key={p.id} className="p-gutter-md flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-body-sm">{p.name}</p>
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {p.category_name} · SKU {p.sku}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-title text-body-md font-semibold tabular-nums">
                      {p.sales_count} sold
                    </p>
                    <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {formatINR(p.price)} each
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
