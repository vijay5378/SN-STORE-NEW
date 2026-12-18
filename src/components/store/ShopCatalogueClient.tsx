'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Filter, Search, X } from 'lucide-react';
import { expandCategorySlugs, MAIN_CATEGORY_TREE } from '@/lib/categories';
import type { Category, Product } from '@/lib/types';
import { ProductCard } from './ProductCard';

interface ShopCatalogueClientProps {
  initialProducts: Product[];
  categories: Category[];
  initialCategory: string;
  initialSearch: string;
  initialBestseller: boolean;
  initialNewArrival: boolean;
  initialPersonalisable: boolean;
}

export function ShopCatalogueClient({
  initialProducts,
  categories,
  initialCategory,
  initialSearch,
  initialBestseller,
  initialNewArrival,
  initialPersonalisable,
}: ShopCatalogueClientProps) {
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory && initialCategory !== 'all' ? initialCategory.split(',').filter(Boolean) : []
  );
  const [priceBand, setPriceBand] = useState<'all' | 'under-399' | '400-799' | '800-plus'>('all');
  const [onlyBestseller, setOnlyBestseller] = useState(initialBestseller);
  const [onlyNewArrival, setOnlyNewArrival] = useState(initialNewArrival);
  const [onlyPersonalisable, setOnlyPersonalisable] = useState(initialPersonalisable);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'bestselling' | 'price-asc' | 'price-desc' | 'newest'>(
    initialNewArrival ? 'newest' : 'featured'
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    jewellery: true,
    'anime-figures': true,
    crochet: true,
  });

  useEffect(() => {
    setSelectedCategories(
      initialCategory && initialCategory !== 'all'
        ? initialCategory.split(',').filter(Boolean)
        : []
    );
    setSearch(initialSearch);
    setOnlyBestseller(initialBestseller);
    setOnlyNewArrival(initialNewArrival);
    setOnlyPersonalisable(initialPersonalisable);
    if (initialNewArrival) setSortBy('newest');
    else if (initialBestseller) setSortBy('bestselling');
  }, [
    initialCategory,
    initialSearch,
    initialBestseller,
    initialNewArrival,
    initialPersonalisable,
  ]);

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedCategories([]);
    setPriceBand('all');
    setOnlyBestseller(false);
    setOnlyNewArrival(false);
    setOnlyPersonalisable(false);
    setOnlyInStock(false);
    setSortBy('featured');
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const expandedSelected = expandCategorySlugs(selectedCategories);
    const list = initialProducts.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.short_description} ${p.sku} ${p.category_name || ''} ${p.parent_category_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (expandedSelected.length > 0) {
        if (!p.category_slug || !expandedSelected.includes(p.category_slug)) return false;
      }
      if (priceBand === 'under-399' && p.price > 399) return false;
      if (priceBand === '400-799' && (p.price < 400 || p.price > 799)) return false;
      if (priceBand === '800-plus' && p.price < 800) return false;

      if (onlyBestseller && !p.is_bestseller) return false;
      if (onlyNewArrival && !p.is_new_arrival) return false;
      if (onlyPersonalisable && !p.is_personalisable) return false;
      if (onlyInStock && p.stock <= 0) return false;
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'bestselling':
        sorted.sort((a, b) => b.sales_count - a.sales_count);
        break;
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        sorted.sort((a, b) => Number(b.is_new_arrival) - Number(a.is_new_arrival) || b.id - a.id);
        break;
      default:
        sorted.sort(
          (a, b) => Number(b.is_bestseller) - Number(a.is_bestseller) || b.sales_count - a.sales_count
        );
    }
    return sorted;
  }, [
    initialProducts,
    search,
    selectedCategories,
    priceBand,
    onlyBestseller,
    onlyNewArrival,
    onlyPersonalisable,
    onlyInStock,
    sortBy,
  ]);

  const filterPanel = (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
        <h2 className="font-title text-title-md text-on-surface">Filters</h2>
        <button
          type="button"
          onClick={resetFilters}
          className="font-label text-label-md text-primary underline"
        >
          Reset
        </button>
      </div>

      {/* Search */}
      <div>
        <label htmlFor="cat-search" className="font-label text-label-md text-on-surface block mb-gutter-xs">
          Search Catalogue
        </label>
        <div className="relative flex items-center">
          <Search className="w-4 h-4 absolute left-3 text-on-surface-variant" />
          <input
            id="cat-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pieces, SKU..."
            className="w-full rounded-sm border border-outline-variant bg-surface pl-9 pr-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Hierarchical Categories */}
      <div className="flex flex-col gap-1.5">
        <p className="font-label text-label-md text-on-surface-variant uppercase mb-1">Category</p>
        {MAIN_CATEGORY_TREE.map((main) => {
          const hasSubs = main.subcategories.length > 0;
          const isOpen = openGroups[main.slug] ?? true;
          const expandedSlugs = expandCategorySlugs([main.slug]);
          const groupCount = initialProducts.filter(
            (p) => p.category_slug && expandedSlugs.includes(p.category_slug)
          ).length;

          return (
            <div key={main.slug} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 py-0.5">
                <label className="flex items-center gap-2 font-body text-body-sm font-medium text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(main.slug)}
                    onChange={() => toggleCategory(main.slug)}
                    className="rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                  <span>{main.name}</span>
                </label>
                <div className="flex items-center gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    ({groupCount})
                  </span>
                  {hasSubs && (
                    <button
                      type="button"
                      aria-label={`Toggle ${main.name}`}
                      onClick={() =>
                        setOpenGroups((prev) => ({ ...prev, [main.slug]: !isOpen }))
                      }
                      className="p-0.5 text-on-surface-variant hover:text-primary"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  )}
                </div>
              </div>

              {hasSubs && isOpen && (
                <div className="pl-5 flex flex-col gap-1 border-l border-outline-variant ml-2">
                  {main.subcategories.map((sub) => {
                    const subCatRow = categories.find((c) => c.slug === sub.slug);
                    const subCount =
                      subCatRow?.product_count ??
                      initialProducts.filter((p) => p.category_slug === sub.slug).length;
                    return (
                      <label
                        key={sub.slug}
                        className="flex items-center justify-between gap-2 font-body text-body-xs text-on-surface-variant cursor-pointer py-0.5"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedCategories.includes(sub.slug)}
                            onChange={() => toggleCategory(sub.slug)}
                            className="rounded-sm border-outline-variant text-primary focus:ring-primary"
                          />
                          <span>{sub.name}</span>
                        </span>
                        <span className="font-label text-label-sm tabular-nums">({subCount})</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Price */}
      <div className="flex flex-col gap-gutter-xs border-t border-outline-variant pt-gutter-md">
        <p className="font-label text-label-md text-on-surface-variant uppercase mb-1">
          Price Range (INR)
        </p>
        {[
          { key: 'all', label: 'All Prices' },
          { key: 'under-399', label: 'Under ₹399' },
          { key: '400-799', label: '₹400 – ₹799' },
          { key: '800-plus', label: '₹800 & Above' },
        ].map((opt) => (
          <label
            key={opt.key}
            className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer py-0.5"
          >
            <input
              type="radio"
              name="price-band"
              checked={priceBand === opt.key}
              onChange={() => setPriceBand(opt.key as typeof priceBand)}
              className="text-primary focus:ring-primary"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>

      {/* Highlights */}
      <div className="flex flex-col gap-gutter-xs border-t border-outline-variant pt-gutter-md">
        <p className="font-label text-label-md text-on-surface-variant uppercase mb-1">
          Highlights
        </p>
        <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer py-0.5">
          <input
            type="checkbox"
            checked={onlyBestseller}
            onChange={(e) => setOnlyBestseller(e.target.checked)}
            className="rounded-sm border-outline-variant text-primary"
          />
          <span>Bestsellers</span>
        </label>
        <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer py-0.5">
          <input
            type="checkbox"
            checked={onlyNewArrival}
            onChange={(e) => setOnlyNewArrival(e.target.checked)}
            className="rounded-sm border-outline-variant text-primary"
          />
          <span>New Arrivals</span>
        </label>
        <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer py-0.5">
          <input
            type="checkbox"
            checked={onlyPersonalisable}
            onChange={(e) => setOnlyPersonalisable(e.target.checked)}
            className="rounded-sm border-outline-variant text-primary"
          />
          <span>Personalised &amp; Engravable</span>
        </label>
        <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer py-0.5">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="rounded-sm border-outline-variant text-primary"
          />
          <span>In Stock Only</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
      {/* Editorial Category Banner */}
      <section className="bg-blush-pink border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl mb-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
        <div className="lg:col-span-7 flex flex-col gap-gutter-sm">
          <p className="font-label text-label-md text-primary uppercase tracking-wider">
            Complete Boutique Catalogue
          </p>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary-container">
            Shop Collectibles, Jewellery, Accessories &amp; Gift Hampers
          </h1>
          <p className="font-body text-body-md text-on-primary-container max-w-prose">
            Explore our multi-category collection of anime collectibles, character merch, room
            posters, everyday jewellery, accessories, and gift hampers dispatched across India.
          </p>
        </div>

        {/* Horizontal Scrollable Category Pill Bar (Mobile) & Quick Pills (Desktop) */}
        <div className="lg:col-span-5 flex items-center gap-2 overflow-x-auto lg:flex-wrap lg:justify-end pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategories([])}
            className={`shrink-0 px-3.5 py-1.5 rounded-full font-label text-label-md border transition-colors ${
              selectedCategories.length === 0
                ? 'bg-deep-brown text-pure-white border-deep-brown'
                : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            All ({initialProducts.length})
          </button>
          {MAIN_CATEGORY_TREE.map((cat) => {
            const active = selectedCategories.length === 1 && selectedCategories[0] === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategories(active ? [] : [cat.slug])}
                className={`shrink-0 px-3.5 py-1.5 rounded-full font-label text-label-md border transition-colors ${
                  active
                    ? 'bg-deep-brown text-pure-white border-deep-brown'
                    : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Collapsible Desktop Sidebar */}
        {!sidebarCollapsed && (
          <aside className="hidden lg:block lg:col-span-3 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sticky top-24">
            {filterPanel}
          </aside>
        )}

        {/* Product Grid */}
        <div className={`${sidebarCollapsed ? 'lg:col-span-12' : 'lg:col-span-9'} flex flex-col gap-gutter-lg`}>
          <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-label text-label-md text-on-surface"
              >
                <Filter className="w-4 h-4" />
                <span>Filters</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-container-lowest font-label text-label-md text-on-surface hover:border-primary"
              >
                <Filter className="w-4 h-4" />
                <span>{sidebarCollapsed ? 'Show Filters' : 'Hide Filters'}</span>
              </button>
              <p className="font-body text-body-md text-on-surface-variant">
                Showing <span className="font-semibold text-on-surface tabular-nums">{filteredProducts.length}</span> curated pieces
              </p>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <label htmlFor="sort-select" className="font-label text-label-md text-on-surface-variant">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="bestselling">Bestselling</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">New Arrivals</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <p className="font-headline text-headline-sm text-on-surface">No matching pieces found</p>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                Try clearing a filter or searching with another term such as necklace, pearl, or hamper.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-gutter-md lg:gap-gutter-lg items-stretch">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-deep-brown/45 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="w-80 max-w-[85vw] bg-surface h-full p-gutter-lg overflow-y-auto border-r border-outline-variant">
            <div className="flex items-center justify-between mb-gutter-md">
              <span className="font-headline text-headline-sm text-on-surface">Refine Pieces</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full mt-gutter-lg py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg"
            >
              Show {filteredProducts.length} Pieces
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileFiltersOpen(false)} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
