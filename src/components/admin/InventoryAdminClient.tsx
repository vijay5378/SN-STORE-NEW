'use client';

import React, { useState } from 'react';
import type { Product } from '@/lib/types';

export function InventoryAdminClient({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [onlyLow, setOnlyLow] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);

  const displayed = onlyLow
    ? products.filter((p) => p.stock <= p.low_stock_threshold)
    : products;

  async function updateStock(productId: number, newStock: number) {
    const safeStock = Math.max(0, newStock);
    setSavingId(productId);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: safeStock }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (p.id === productId ? { ...p, stock: safeStock } : p))
        );
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Inventory Control</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Monitor low-stock store SKUs and restock units in real time.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOnlyLow(!onlyLow)}
            className={`px-3 py-2 rounded-sm border font-label text-label-md ${
              onlyLow
                ? 'bg-warning-container border-warning text-warning'
                : 'bg-surface-container-lowest border-outline-variant text-on-surface'
            }`}
          >
            {onlyLow ? 'Showing Low Stock Only' : 'Filter Low Stock Alerts'}
          </button>
        </div>
      </header>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                  SKU &amp; Piece
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                  Category
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                  Current Stock
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md uppercase text-on-surface-variant">
                  Quick Adjust
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {displayed.map((p) => {
                const isLow = p.stock <= p.low_stock_threshold;
                return (
                  <tr key={p.id}>
                    <td className="px-gutter-md py-3">
                      <p className="font-medium text-on-surface">{p.name}</p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {p.sku} · Alert ≤ {p.low_stock_threshold}
                      </p>
                    </td>
                    <td className="px-gutter-md py-3">{p.category_name}</td>
                    <td className="px-gutter-md py-3 tabular-nums">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          p.stock === 0
                            ? 'bg-error-container text-error'
                            : isLow
                              ? 'bg-warning-container text-warning'
                              : 'bg-success-container text-success'
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="px-gutter-md py-3">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={savingId === p.id}
                          onClick={() => updateStock(p.id, p.stock - 1)}
                          className="px-2.5 py-1 rounded-sm border border-outline-variant hover:bg-surface-container-low"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          disabled={savingId === p.id}
                          onClick={() => updateStock(p.id, p.stock + 5)}
                          className="px-2.5 py-1 rounded-sm border border-outline-variant hover:bg-blush-pink"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          disabled={savingId === p.id}
                          onClick={() => updateStock(p.id, p.stock + 15)}
                          className="px-2.5 py-1 rounded-sm bg-deep-brown text-pure-white hover:bg-primary"
                        >
                          +15 Restock
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
