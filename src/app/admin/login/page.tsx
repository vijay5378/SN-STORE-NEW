'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ArrowLeft } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Invalid credentials.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Unable to reach authentication service.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between p-gutter-md lg:p-gutter-xl">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Storefront</span>
        </Link>
        <span className="font-label text-label-md text-primary">Atelier Console</span>
      </div>

      <div className="max-w-md w-full mx-auto bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-blush-pink text-primary mx-auto flex items-center justify-center mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-headline text-headline-md text-on-surface">SN STORE Admin</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Sign in to manage product inventory, orders, gift banners, and analytics.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Studio Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="atelier@snstore.in"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
            />
          </label>

          {error && (
            <div className="p-3 rounded-sm bg-error-container text-error font-body text-body-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-60 font-label text-label-lg transition-colors"
          >
            {loading ? 'Signing In...' : 'Sign In to Admin Console'}
          </button>
        </form>
      </div>

      <p className="text-center font-body text-body-sm text-on-surface-variant pb-4">
        © 2026 SN STORE · Protected Operations Console
      </p>
    </div>
  );
}
