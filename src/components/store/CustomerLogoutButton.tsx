'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function CustomerLogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await fetch('/api/account/logout', { method: 'POST' });
      router.push('/account/login');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleLogout}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-blush-pink font-label text-label-md transition-colors"
    >
      <LogOut className="w-4 h-4" />
      <span>{busy ? 'Signing out...' : 'Sign Out'}</span>
    </button>
  );
}
