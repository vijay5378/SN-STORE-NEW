'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  Gift,
  Grid,
  Heart,
  Home,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { InstagramIcon } from '@/components/icons/SocialIcons';
import { MAIN_CATEGORY_TREE } from '@/lib/categories';
import { DEFAULT_INSTAGRAM_URL, DEFAULT_INSTAGRAM_USERNAME } from '@/lib/social';
import type { SiteContent } from '@/lib/types';
import { SearchOverlay } from './SearchOverlay';
import { useStore } from './StoreContext';

export function StoreHeader({
  announcement,
  instagramUrl = DEFAULT_INSTAGRAM_URL,
  instagramUsername = DEFAULT_INSTAGRAM_USERNAME,
}: {
  announcement: SiteContent['announcement'];
  instagramUrl?: string;
  instagramUsername?: string;
}) {
  const pathname = usePathname();
  const { cartCount, wishlist, openCart } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>('jewellery');
  const [searchOpen, setSearchOpen] = useState(false);

  const navLinkClass = (active: boolean) =>
    `font-label text-label-lg transition-colors duration-state-change ${
      active
        ? 'text-primary border-b-2 border-primary pb-0.5'
        : 'text-on-surface hover:text-primary'
    }`;

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-deep-brown text-warm-ivory py-2 px-gutter-md lg:px-gutter-lg no-print">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-gutter-md">
          <p className="font-label text-label-md tracking-wide text-center md:text-left w-full md:w-auto">
            {announcement.leftText}
          </p>
          <div className="hidden md:flex items-center gap-gutter-lg shrink-0">
            <span className="font-label text-label-md text-blush-pink">
              {announcement.promoText}
            </span>
            <Link
              href="/track-order"
              className="font-label text-label-md underline underline-offset-4 hover:text-blush-pink transition-colors duration-state-change"
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>

      {/* Primary Header */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant no-print">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-3.5 flex items-center justify-between gap-2 sm:gap-gutter-md">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="xl:hidden w-8 h-8 sm:w-10 sm:h-10 rounded-sm flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/" className="flex flex-col items-start min-w-0">
              <span className="font-headline text-title-lg sm:text-headline-sm tracking-wide text-on-surface whitespace-nowrap">
                SN STORE
              </span>
              <span className="hidden sm:block font-label text-label-md text-on-surface-variant">
                Discover Things You&apos;ll Love.
              </span>
            </Link>
          </div>

          <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-gutter-lg">
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Home
            </Link>
            <Link href="/shop" className={navLinkClass(pathname === '/shop')}>
              Shop All
            </Link>

            <div className="relative group py-1">
              <Link
                href="/shop"
                className={`inline-flex items-center gap-1 ${navLinkClass(
                  pathname.startsWith('/collections/') &&
                    pathname !== '/collections/gift-hampers' &&
                    pathname !== '/collections/personalised-gifts' &&
                    pathname !== '/collections/new-arrivals'
                )}`}
              >
                <span>Collections</span>
                <ChevronDown className="w-4 h-4" />
              </Link>
              <div className="hidden group-hover:grid grid-cols-4 gap-gutter-md absolute left-0 top-full w-[760px] bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg shadow-atelier z-40">
                {MAIN_CATEGORY_TREE.map((cat) => (
                  <div key={cat.slug} className="flex flex-col gap-1.5">
                    <Link
                      href={`/shop?category=${cat.slug}`}
                      className="font-label text-label-md text-deep-brown uppercase tracking-wider hover:text-primary"
                    >
                      {cat.name}
                    </Link>
                    {cat.subcategories.length > 0 ? (
                      <ul className="flex flex-col gap-1 pl-0.5">
                        {cat.subcategories.map((sub) => (
                          <li key={sub.slug}>
                            <Link
                              href={`/shop?category=${sub.slug}`}
                              className="font-body text-body-sm text-on-surface-variant hover:text-primary"
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <Link
                        href={`/shop?category=${cat.slug}`}
                        className="font-body text-body-xs text-on-surface-variant hover:text-primary"
                      >
                        Explore {cat.name}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Link
              href="/collections/gift-hampers"
              className={navLinkClass(pathname === '/collections/gift-hampers')}
            >
              Gift Hampers
            </Link>
            <Link
              href="/collections/personalised-gifts"
              className={navLinkClass(pathname === '/collections/personalised-gifts')}
            >
              Personalised
            </Link>
            <Link
              href="/build-gift-hamper"
              className={navLinkClass(pathname === '/build-gift-hamper')}
            >
              Build Gift Hamper
            </Link>
            <Link
              href="/collections/newly-launched"
              className={navLinkClass(pathname === '/collections/newly-launched')}
            >
              Newly Launched
            </Link>
          </nav>

          <div className="flex items-center gap-1 sm:gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open product search"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Follow SN STORE on Instagram (${instagramUsername})`}
              title={`Instagram ${instagramUsername}`}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-on-surface hover:text-primary hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <InstagramIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            </a>
            <Link
              href="/account"
              aria-label="Customer Account"
              title="My Account"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </Link>
            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlist.length})`}
              className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary" />
              )}
            </Link>
            <button
              type="button"
              onClick={openCart}
              aria-label={`Open shopping bag with ${cartCount} items`}
              className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-sm border border-outline-variant bg-surface-container-lowest hover:border-primary transition-colors duration-state-change"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-label text-label-md tabular-nums">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Search Overlay */}
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-deep-brown/45 flex xl:hidden no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile menu"
        >
          <div className="w-80 max-w-[85vw] bg-surface h-full p-gutter-lg flex flex-col justify-between border-r border-outline-variant overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md mb-gutter-lg">
                <div>
                  <span className="font-headline text-headline-sm text-on-surface block">
                    SN STORE
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    Discover Things You&apos;ll Love.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ul className="flex flex-col gap-2">
                <li>
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1.5 font-body text-body-lg text-on-surface hover:text-primary"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1.5 font-body text-body-lg text-on-surface hover:text-primary"
                  >
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link
                    href="/shop?newArrival=1"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1.5 font-body text-body-lg text-primary font-medium"
                  >
                    Newly Launched
                  </Link>
                </li>

                {MAIN_CATEGORY_TREE.map((cat) => {
                  const hasSubs = cat.subcategories.length > 0;
                  const isOpen = expandedMobileCat === cat.slug;
                  return (
                    <li key={cat.slug} className="border-t border-outline-variant/60 pt-1.5">
                      {hasSubs ? (
                        <div>
                          <div className="flex items-center justify-between">
                            <Link
                              href={`/shop?category=${cat.slug}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className="py-1 font-body text-body-lg text-on-surface hover:text-primary"
                            >
                              {cat.name}
                            </Link>
                            <button
                              type="button"
                              aria-label={`Toggle ${cat.name} subcategories`}
                              onClick={() => setExpandedMobileCat(isOpen ? null : cat.slug)}
                              className="p-1.5 text-on-surface-variant hover:text-primary"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                              />
                            </button>
                          </div>
                          {isOpen && (
                            <ul className="pl-3 pb-1 flex flex-col gap-1">
                              {cat.subcategories.map((sub) => (
                                <li key={sub.slug}>
                                  <Link
                                    href={`/shop?category=${sub.slug}`}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="block py-1 font-body text-body-sm text-on-surface-variant hover:text-primary"
                                  >
                                    {sub.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ) : (
                        <Link
                          href={`/shop?category=${cat.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1 font-body text-body-lg text-on-surface hover:text-primary"
                        >
                          {cat.name}
                        </Link>
                      )}
                    </li>
                  );
                })}

                <li className="pt-2 border-t border-outline-variant">
                  <Link
                    href="/build-gift-hamper"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-1 font-body text-body-lg text-primary font-semibold"
                  >
                    Build Your Own Gift Hamper
                  </Link>
                </li>
              </ul>
            </div>

            <div className="pt-gutter-lg border-t border-outline-variant flex flex-col gap-2">
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-md text-on-surface hover:text-primary"
              >
                My Account
              </Link>
              <Link
                href="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-md text-on-surface hover:text-primary"
              >
                Track Your Order
              </Link>
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-md text-on-surface hover:text-primary"
              >
                About SN STORE
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-md text-on-surface hover:text-primary"
              >
                Contact &amp; Support
              </Link>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-2 font-label text-label-md text-on-surface hover:text-primary"
              >
                <InstagramIcon className="w-4 h-4" />
                <span>Instagram · {instagramUsername}</span>
              </a>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-md text-primary"
              >
                Admin Console
              </Link>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
        </div>
      )}

      {/* Mobile Bottom Quick Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-outline-variant px-gutter-md py-2 grid grid-cols-4 gap-1 no-print"
      >
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 ${
            pathname === '/' ? 'text-primary' : 'text-on-surface-variant'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="font-label text-label-sm">Home</span>
        </Link>
        <Link
          href="/shop"
          className={`flex flex-col items-center gap-0.5 ${
            pathname === '/shop' || pathname.startsWith('/collections')
              ? 'text-primary'
              : 'text-on-surface-variant'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span className="font-label text-label-sm">Shop</span>
        </Link>
        <Link
          href="/build-gift-hamper"
          className={`flex flex-col items-center gap-0.5 ${
            pathname === '/build-gift-hamper' ? 'text-primary' : 'text-on-surface-variant'
          }`}
        >
          <Gift className="w-5 h-5" />
          <span className="font-label text-label-sm">Hamper</span>
        </Link>
        <button
          type="button"
          onClick={openCart}
          className="flex flex-col items-center gap-0.5 text-on-surface-variant"
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="font-label text-label-sm tabular-nums">Bag ({cartCount})</span>
        </button>
      </nav>
    </>
  );
}
