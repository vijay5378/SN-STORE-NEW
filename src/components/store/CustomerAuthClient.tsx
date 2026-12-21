'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, UserPlus } from 'lucide-react';

export function CustomerAuthClient({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint = mode === 'register' ? '/api/account/register' : '/api/account/login';
      const payload =
        mode === 'register' ? { name, email, phone, password } : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }
      router.push('/account');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md w-full mx-auto bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full bg-blush-pink text-primary mx-auto flex items-center justify-center mb-3">
          {mode === 'register' ? <UserPlus className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
        </div>
        <h1 className="font-headline text-headline-md text-on-surface">
          {mode === 'register' ? 'Create Your Account' : 'Welcome Back'}
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          {mode === 'register'
            ? 'Save your orders, view hamper details, and get quick studio support.'
            : 'Sign in to view your SN STORE order history and live status.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {mode === 'register' && (
          <>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Full Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aanya Kulkarni"
                className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Mobile Number (10 digits)
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
              />
            </label>
          </>
        )}

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">Email Address *</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2.5 text-body-md focus:border-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">Password *</span>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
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
          {loading
            ? 'Please wait...'
            : mode === 'register'
              ? 'Create Account'
              : 'Sign In to My Account'}
        </button>
      </form>

      <div className="pt-3 border-t border-outline-variant text-center font-body text-body-sm text-on-surface-variant">
        {mode === 'login' ? (
          <p>
            New to SN STORE?{' '}
            <Link href="/account/register" className="text-primary font-medium hover:underline">
              Create an account
            </Link>
          </p>
        ) : (
          <p>
            Already have an account?{' '}
            <Link href="/account/login" className="text-primary font-medium hover:underline">
              Sign in instead
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
