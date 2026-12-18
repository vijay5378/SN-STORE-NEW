'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '@/components/icons/SocialIcons';
import { buildWhatsAppUrl, formatWhatsAppDisplayNumber } from '@/lib/social';

export function ContactFormClient({
  supportEmail,
  supportPhone,
  supportHours,
  studioAddress,
  instagramUsername,
  instagramUrl,
  whatsappNumber,
  whatsappWelcomeMessage,
}: {
  supportEmail: string;
  supportPhone: string;
  supportHours: string;
  studioAddress: string;
  instagramUsername: string;
  instagramUrl: string;
  whatsappNumber: string;
  whatsappWelcomeMessage: string;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, orderNumber, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Could not send message.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || 'Message received.');
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setOrderNumber('');
      setMessage('');
    } catch {
      setStatus('error');
      setFeedback('Network error sending message.');
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
            Studio Care
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface mb-2">Contact Us</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Questions about custom gift hampers, bulk orders, anime collectibles, jewellery styling,
            or an active shipment? Our Mumbai studio responds within 24 hours.
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-label text-label-md text-on-surface">Email</p>
              <p className="font-body text-body-sm text-on-surface-variant">{supportEmail}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-label text-label-md text-on-surface">Phone &amp; WhatsApp</p>
              <p className="font-body text-body-sm text-on-surface-variant">{supportPhone}</p>
              <p className="font-label text-label-sm text-on-surface-variant">{supportHours}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-label text-label-md text-on-surface">Boutique Studio</p>
              <p className="font-body text-body-sm text-on-surface-variant">{studioAddress}</p>
            </div>
          </div>

          <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-sm">
            <a
              href={buildWhatsAppUrl(whatsappNumber, whatsappWelcomeMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-2.5 rounded-sm border border-outline-variant bg-surface hover:border-primary hover:bg-blush-pink text-on-surface font-label text-label-md inline-flex items-center justify-between gap-2 transition-colors duration-state-change"
            >
              <span className="inline-flex items-center gap-2.5">
                <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
                <span>Chat on WhatsApp</span>
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {formatWhatsAppDisplayNumber(whatsappNumber)}
              </span>
            </a>

            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-2.5 rounded-sm border border-outline-variant bg-surface hover:border-primary hover:bg-blush-pink text-on-surface font-label text-label-md inline-flex items-center justify-between gap-2 transition-colors duration-state-change"
            >
              <span className="inline-flex items-center gap-2.5">
                <InstagramIcon className="w-4 h-4 text-primary shrink-0" />
                <span>Follow on Instagram</span>
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {instagramUsername}
              </span>
            </a>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-headline-sm text-on-surface">Send a Note to Our Team</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Full Name *</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Email Address *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mobile Number</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Order Number (Optional)
            </span>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. SN-2049"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md uppercase focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">Subject *</span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Custom hamper, order query, or product advice"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">Message *</span>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rounded-sm border border-outline-variant bg-surface p-3 text-body-md focus:border-primary focus:outline-none"
          />
        </label>

        {feedback && (
          <div
            className={`p-3 rounded-sm flex items-center gap-2 font-body text-body-sm ${
              status === 'error'
                ? 'bg-error-container text-error'
                : 'bg-success-container text-success'
            }`}
          >
            {status === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{feedback}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="py-3 px-6 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-lg transition-colors self-start"
        >
          {status === 'submitting' ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}
