'use client';

import { Printer } from 'lucide-react';

export function PrintOrderButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-blush-pink font-label text-label-md text-on-surface no-print"
    >
      <Printer className="w-4 h-4" />
      <span>Print Invoice</span>
    </button>
  );
}
