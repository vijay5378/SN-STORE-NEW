'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';

export function OrderVerificationGate({ orderNumber }: { orderNumber: string }) {
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!contact.trim()) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        orderNumber,
        contact: contact.trim(),
      });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not verify order ownership.');
        setLoading(false);
        return;
      }
      window.location.reload();
    } catch {
      setError('Unable to verify right now. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg w-full mx-auto px-gutter-md py-gutter-xl">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <div className="w-12 h-12 rounded-full bg-blush-pink border border-outline-variant flex items-center justify-center text-primary">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
            Order Privacy Protection
          </p>
          <h1 className="font-headline text-headline-md text-on-surface">
            Verify Order #{orderNumber.toUpperCase()}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-2">
            To protect customer address and contact details, please enter the mobile number or email address used for this order.
          </p>
        </div>

        <form onSubmit={handleVerify} className="w-full flex flex-col gap-3 text-left">
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Registered 10-digit mobile or email"
            className="w-full rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
          />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-lg transition-colors"
          >
            {loading ? 'Verifying...' : 'View Order Receipt'}
          </button>
        </form>
      </div>
    </div>
  );
}
