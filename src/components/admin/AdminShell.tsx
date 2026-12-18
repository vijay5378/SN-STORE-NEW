'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  FileText,
  FolderTree,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Store,
  Tag,
  Truck,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import type { AdminPermission, AdminSessionPayload } from '@/lib/types';

interface NavItem {
  href: string;
  label: string;
  permission: AdminPermission;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Overview', permission: 'analytics', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', permission: 'products', icon: Package },
  { href: '/admin/categories', label: 'Categories', permission: 'categories', icon: FolderTree },
  { href: '/admin/orders', label: 'Orders', permission: 'orders', icon: Truck },
  { href: '/admin/gift-hampers', label: 'Gift Hampers', permission: 'orders', icon: Gift },
  { href: '/admin/customers', label: 'Customers', permission: 'customers', icon: Users },
  { href: '/admin/inventory', label: 'Inventory', permission: 'products', icon: Warehouse },
  { href: '/admin/security', label: 'Security Audit', permission: 'settings', icon: Settings },
  { href: '/admin/coupons', label: 'Coupons', permission: 'coupons', icon: Tag },
  { href: '/admin/reports', label: 'Sales & Reports', permission: 'reports', icon: BarChart3 },
  { href: '/admin/content', label: 'Website Content', permission: 'content', icon: FileText },
  { href: '/admin/support', label: 'Support & Reviews', permission: 'support', icon: MessageSquare },
  { href: '/admin/settings', label: 'Settings & Roles', permission: 'settings', icon: Settings },
];

export function AdminShell({
  session,
  children,
}: {
  session: AdminSessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const allowedNav = ADMIN_NAV.filter(
    (item) => session.role === 'super_admin' || session.permissions.includes(item.permission)
  );

  async function handleLogout() {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  const navList = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-gutter-lg">
        <div className="border-b border-outline-variant pb-gutter-md">
          <span className="font-headline text-headline-sm text-on-surface block">SN STORE</span>
          <span className="font-label text-label-md text-primary">Atelier Admin Console</span>
        </div>

        <nav aria-label="Admin navigation" className="flex flex-col gap-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-sm font-label text-label-lg transition-colors ${
                  active
                    ? 'bg-blush-pink text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
        <div className="bg-surface-container-low rounded-sm p-2.5">
          <p className="font-label text-label-md text-on-surface truncate">{session.name}</p>
          <p className="font-body text-body-sm text-on-surface-variant capitalize">
            {session.role.replace('_', ' ')}
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 font-label text-label-md text-primary hover:underline py-1"
        >
          <Store className="w-4 h-4" />
          <span>View Live Storefront</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 font-label text-label-md text-on-surface-variant hover:text-error py-1 text-left"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex w-64 min-h-screen flex-col justify-between bg-surface-container-lowest border-r border-outline-variant p-gutter-lg shrink-0 sticky top-0 h-screen overflow-y-auto">
        {navList}
      </aside>

      {/* Mobile / iPad Top Bar + Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-gutter-md py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="w-9 h-9 rounded-sm border border-outline-variant flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <span className="font-headline text-title-lg text-on-surface block leading-none">
                SN STORE
              </span>
              <span className="font-label text-label-sm text-primary">Admin Console</span>
            </div>
          </div>

          <Link
            href="/"
            className="px-3 py-1.5 rounded-sm border border-outline-variant font-label text-label-sm text-on-surface"
          >
            Storefront
          </Link>
        </div>

        <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-full overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Tablet / Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-deep-brown/45" role="dialog" aria-modal="true">
          <aside className="w-72 max-w-[85vw] bg-surface-container-lowest h-full p-gutter-lg border-r border-outline-variant overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {navList}
          </aside>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
