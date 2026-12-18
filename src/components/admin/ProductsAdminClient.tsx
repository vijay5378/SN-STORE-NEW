'use client';

import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { formatINR, getCardThumbnailSrc } from '@/lib/format';
import type { Category, Product, ProductVariant } from '@/lib/types';

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  category_id: number;
  price: string;
  compare_at_price: string;
  stock: string;
  low_stock_threshold: string;
  short_description: string;
  description: string;
  materials: string;
  dimensions: string;
  care_instructions: string;
  badge: string;
  images: string[];
  variants: ProductVariant[];
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_personalisable: boolean;
  is_gift_box_eligible: boolean;
  is_demo_inventory: boolean;
  is_active: boolean;
}

function emptyForm(defaultCatId: number): ProductFormState {
  return {
    name: '',
    sku: `SN-NEW-${Math.floor(10 + Math.random() * 89)}`,
    category_id: defaultCatId,
    price: '',
    compare_at_price: '',
    stock: '15',
    low_stock_threshold: '5',
    short_description: '',
    description: '',
    materials: 'Anti-tarnish 316L stainless steel, 18k gold PVD finish',
    dimensions: '',
    care_instructions: 'Avoid perfumes and store in the provided SN STORE velvet pouch.',
    badge: '',
    images: ['/images/necklaces-minimal-gold.jpg'],
    variants: [{ name: 'Warm Gold', colorHex: '#D4AF37' }],
    is_bestseller: false,
    is_new_arrival: true,
    is_personalisable: false,
    is_gift_box_eligible: true,
    is_demo_inventory: false,
    is_active: true,
  };
}

export function ProductsAdminClient({
  initialProducts,
  categories,
}: {
  initialProducts: Product[];
  categories: Category[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() => emptyForm(categories[0]?.id ?? 1));
  const [newVariantName, setNewVariantName] = useState('');
  const [newVariantHex, setNewVariantHex] = useState('#C99A83');
  const [newImgUrl, setNewImgUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && String(p.category_id) !== catFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.category_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, catFilter]);

  async function refreshProducts() {
    const res = await fetch('/api/admin/products');
    if (res.ok) {
      const data = (await res.json()) as { products: Product[] };
      setProducts(data.products);
    }
  }

  function openNewModal() {
    setError('');
    setForm(emptyForm(categories[0]?.id ?? 1));
    setModalOpen(true);
  }

  function openEditModal(p: Product) {
    setError('');
    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      category_id: p.category_id,
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : '',
      stock: String(p.stock),
      low_stock_threshold: String(p.low_stock_threshold),
      short_description: p.short_description,
      description: p.description,
      materials: p.materials,
      dimensions: p.dimensions,
      care_instructions: p.care_instructions,
      badge: p.badge,
      images: p.images.length > 0 ? p.images : ['/images/hero-editorial.jpg'],
      variants: p.variants.length > 0 ? p.variants : [{ name: 'Standard', colorHex: '#C99A83' }],
      is_bestseller: p.is_bestseller,
      is_new_arrival: p.is_new_arrival,
      is_personalisable: p.is_personalisable,
      is_gift_box_eligible: p.is_gift_box_eligible,
      is_demo_inventory: p.is_demo_inventory,
      is_active: p.is_active,
    });
    setModalOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || 'Image upload failed.');
      } else {
        setForm((prev) => ({ ...prev, images: [data.url!, ...prev.images] }));
      }
    } catch {
      setError('Network error uploading image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        category_id: Number(form.category_id),
        price: Number(form.price),
        compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
        stock: Number(form.stock),
        low_stock_threshold: Number(form.low_stock_threshold),
        short_description: form.short_description,
        description: form.description || form.short_description,
        materials: form.materials,
        dimensions: form.dimensions,
        care_instructions: form.care_instructions,
        badge: form.badge,
        images: form.images,
        variants: form.variants,
        is_bestseller: form.is_bestseller,
        is_new_arrival: form.is_new_arrival,
        is_personalisable: form.is_personalisable,
        is_gift_box_eligible: form.is_gift_box_eligible,
        is_demo_inventory: form.is_demo_inventory,
        is_active: form.is_active,
      };

      const url = form.id ? `/api/admin/products/${form.id}` : '/api/admin/products';
      const method = form.id ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Failed to save product.');
        setSaving(false);
        return;
      }

      await refreshProducts();
      setModalOpen(false);
    } catch {
      setError('Network error saving product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number, name: string) {
    if (!window.confirm(`Delete "${name}" from catalogue?`)) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshProducts();
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Product Management</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Manage collectibles, jewellery, accessories &amp; gift hampers, upload imagery, variants,
            and pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-gutter-md">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SKU..."
            className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest pl-9 pr-3 py-2 text-body-sm focus:border-primary focus:outline-none"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm focus:border-primary focus:outline-none"
        >
          <option value="all">All Categories ({products.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Responsive Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Product
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Category
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Price
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Stock
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase">
                  Status
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-on-surface-variant uppercase text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-low/40">
                  <td className="px-gutter-md py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={getCardThumbnailSrc(p.images[0] || '/images/hero-multi-category.jpg')}
                        alt={p.name}
                        loading="lazy"
                        className="w-11 h-11 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                      />
                      <div>
                        <p className="font-medium text-on-surface">{p.name}</p>
                        <p className="font-label text-label-sm text-on-surface-variant">
                          SKU: {p.sku}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-gutter-md py-3">{p.category_name}</td>
                  <td className="px-gutter-md py-3 tabular-nums font-medium">
                    {formatINR(p.price)}
                  </td>
                  <td className="px-gutter-md py-3 tabular-nums">
                    <span
                      className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                        p.stock === 0
                          ? 'bg-error-container text-error'
                          : p.stock <= p.low_stock_threshold
                            ? 'bg-warning-container text-warning'
                            : 'bg-success-container text-success'
                      }`}
                    >
                      {p.stock} units
                    </span>
                  </td>
                  <td className="px-gutter-md py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                        p.is_active
                          ? 'bg-blush-pink text-on-primary-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {p.is_active ? 'Live' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-gutter-md py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 rounded-sm border border-outline-variant hover:bg-blush-pink"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id, p.name)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 rounded-sm border border-outline-variant hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-deep-brown/45 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface border border-outline-variant rounded-md max-w-3xl w-full max-h-[90vh] overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md shadow-atelier">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm text-on-surface">
                {form.id ? 'Edit Product' : 'Add New Product'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-md">Product Name *</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">SKU *</span>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md uppercase"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Category *</span>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Price (INR ₹) *</span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Compare-at Price (Optional ₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={form.compare_at_price}
                    onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Stock Quantity *</span>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Low Stock Alert Threshold</span>
                  <input
                    type="number"
                    min={1}
                    value={form.low_stock_threshold}
                    onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Short Summary *</span>
                <input
                  type="text"
                  required
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md">Full Editorial Description</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="rounded-sm border border-outline-variant bg-surface-container-lowest p-3 text-body-md"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Materials</span>
                  <input
                    type="text"
                    value={form.materials}
                    onChange={(e) => setForm({ ...form, materials: e.target.value })}
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md">Badge Label</span>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="Bestseller, New Arrival, Gift Ready..."
                    className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm"
                  />
                </label>
              </div>

              {/* Image Upload & Gallery */}
              <div className="border border-outline-variant rounded-sm p-gutter-md bg-surface-container-low flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-label-md text-on-surface">
                    Product Images (Upload or Add Path)
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary cursor-pointer font-label text-label-sm">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  {form.images.map((src, idx) => (
                    <div key={`${src}-${idx}`} className="relative w-16 h-20 border border-outline-variant rounded-sm overflow-hidden bg-soft-beige">
                      <img src={src} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="Remove image"
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-deep-brown/80 text-white flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImgUrl}
                    onChange={(e) => setNewImgUrl(e.target.value)}
                    placeholder="Or paste /images/... or external URL"
                    className="flex-1 rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-body-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newImgUrl.trim()) return;
                      setForm((prev) => ({ ...prev, images: [...prev.images, newImgUrl.trim()] }));
                      setNewImgUrl('');
                    }}
                    className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-label text-label-sm"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Variants */}
              <div className="border border-outline-variant rounded-sm p-gutter-md bg-surface-container-low flex flex-col gap-2">
                <span className="font-label text-label-md text-on-surface">Finish Variants</span>
                <div className="flex flex-wrap gap-2">
                  {form.variants.map((v, idx) => (
                    <span
                      key={`${v.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm"
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: v.colorHex }}
                      />
                      <span>{v.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-error ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    value={newVariantName}
                    onChange={(e) => setNewVariantName(e.target.value)}
                    placeholder="Variant name (e.g. Rose Gold)"
                    className="flex-1 min-w-[160px] rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-body-sm"
                  />
                  <input
                    type="color"
                    value={newVariantHex}
                    onChange={(e) => setNewVariantHex(e.target.value)}
                    className="w-10 h-9 rounded-sm border border-outline-variant"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newVariantName.trim()) return;
                      setForm((prev) => ({
                        ...prev,
                        variants: [
                          ...prev.variants,
                          { name: newVariantName.trim(), colorHex: newVariantHex },
                        ],
                      }));
                      setNewVariantName('');
                    }}
                    className="px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-label text-label-sm"
                  >
                    Add Variant
                  </button>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-4">
                {[
                  { key: 'is_active', label: 'Visible on Storefront' },
                  { key: 'is_bestseller', label: 'Bestseller' },
                  { key: 'is_new_arrival', label: 'New Arrival' },
                  { key: 'is_personalisable', label: 'Personalisable' },
                  { key: 'is_gift_box_eligible', label: 'Gift Hamper Eligible' },
                ].map((flag) => (
                  <label key={flag.key} className="inline-flex items-center gap-2 text-body-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(form[flag.key as keyof ProductFormState])}
                      onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                      className="rounded-sm text-primary"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>

              {error && <p className="text-body-sm text-error">{error}</p>}

              <div className="flex justify-end gap-gutter-sm pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
                >
                  {saving ? 'Saving...' : form.id ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
