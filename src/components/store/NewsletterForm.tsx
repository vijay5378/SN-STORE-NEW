'use client';

import React, { useState } from 'react';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('submitting');
    setMessage('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Could not subscribe.');
        return;
      }
      setStatus('success');
      setMessage(data.message || 'Subscribed to SN STORE Journal.');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Network error while subscribing.');
    }
  }

  return (
    <div className="flex flex-col gap-gutter-sm items-center">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-gutter-sm max-w-md mx-auto w-full"
      >
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 rounded-sm border border-outline-variant bg-surface-container-lowest px-gutter-md py-2.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="px-gutter-lg py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-60 font-label text-label-lg transition-colors duration-state-change"
        >
          {status === 'submitting' ? 'Joining...' : 'Subscribe'}
        </button>
      </form>
      {message && (
        <p
          className={`font-body text-body-sm ${
            status === 'error' ? 'text-error' : 'text-success'
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
