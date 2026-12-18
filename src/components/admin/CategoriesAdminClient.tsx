'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { formatINR } from '@/lib/format';
import type { Category } from '@/lib/types';

export function CategoriesAdminClient({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('/images/hero-editorial.jpg');
  const [startingPrice, setStartingPrice] = useState('399');
  const [sortOrder, setSortOrder] = useState('10');
  const [isVisible, setIsVisible] = useState(true);
  const [error, setError] = useState('');

  async function refresh() {
    const res = await fetch('/api/admin/categories');
    if (res.ok) {
      const data = (await res.json()) as { categories: Category[] };
      setCategories(data.categories);
    }
  }

  function openNew() {
    setEditId(null);
    setName('');
    setDescription('');
    setImage('/images/hero-editorial.jpg');
    setStartingPrice('399');
    setSortOrder(String(categories.length + 1));
    setIsVisible(true);
    setError('');
    setModalOpen(true);
  }

  function openEdit(c: Category) {
    setEditId(c.id);
    setName(c.name);
    setDescription(c.description);
    setImage(c.image);
    setStartingPrice(String(c.starting_price));
    setSortOrder(String(c.sort_order));
    setIsVisible(c.is_visible);
    setError('');
    setModalOpen(true);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (res.ok && data.url) setImage(data.url);
    else setError(data.error || 'Upload failed.');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const payload = {
      name,
      description,
      image,
      starting_price: Number(startingPrice || 0),
      sort_order: Number(sortOrder || 0),
      is_visible: isVisible,
    };
    const res = await fetch(editId ? `/api/admin/categories/${editId}` : '/api/admin/categories', {
      method: editId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error || 'Failed to save category.');
      return;
    }
    await refresh();
    setModalOpen(false);
  }

  async function handleDelete(c: Category) {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      window.alert(data.error || 'Could not delete category.');
      return;
    }
    await refresh();
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Category Management</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Organise Shop by Category cards, starting prices, display order, and storefront visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
        {categories.map((cat) => (
          <article
            key={cat.id}
            className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden flex flex-col justify-between"
          >
            <div className="flex gap-gutter-md p-gutter-md">
              <img
                src={cat.image || '/images/hero-editorial.jpg'}
                alt={cat.name}
                className="w-20 h-24 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-editorial-lg text-on-surface truncate">
                    {cat.name}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                      cat.is_visible
                        ? 'bg-success-container text-success'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {cat.is_visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant line-clamp-2 mt-1">
                  {cat.description}
                </p>
                <p className="font-label text-label-sm text-primary mt-2">
                  {cat.product_count ?? 0} products · From {formatINR(cat.starting_price)}
                </p>
              </div>
            </div>

            <div className="px-gutter-md py-2.5 bg-surface-container-low border-t border-outline-variant flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant">
                Order #{cat.sort_order}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-blush-pink font-label text-label-sm"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-error-container hover:text-error"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-deep-brown/45 flex items-center justify-center p-gutter-md" role="dialog" aria-modal="true">
          <div className="bg-surface border border-outline-variant rounded-md max-w-lg w-full p-gutter-lg flex flex-col gap-gutter-md shadow-atelier">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm">
                {editId ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Category Name *</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Description</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-sm border border-outline-variant bg-surface-container-lowest p-3 text-body-md"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Starting Price (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value)}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Display Order</span>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>
              </div>
              <div className="flex items-center gap-3">
                <img src={image} alt="" className="w-12 h-14 object-cover rounded-sm border border-outline-variant" />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest cursor-pointer font-label text-label-sm">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image</span>
                  <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-body-sm">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="rounded-sm text-primary"
                />
                <span>Visible on Storefront</span>
              </label>
              {error && <p className="text-body-sm text-error">{error}</p>}
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
