'use client';

import React, { useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import type { SiteContent } from '@/lib/types';

export function ContentAdminClient({ initialContent }: { initialContent: SiteContent }) {
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  async function uploadBannerImage(
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'giftBox' | 'atelier'
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setError(data.error || 'Image upload failed.');
      return;
    }
    if (target === 'hero') {
      setContent((c) => ({ ...c, hero: { ...c.hero, image: data.url! } }));
    } else if (target === 'giftBox') {
      setContent((c) => ({ ...c, giftBoxBand: { ...c.giftBoxBand, image: data.url! } }));
    } else {
      setContent((c) => ({ ...c, atelierStory: { ...c.atelierStory, image: data.url! } }));
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) {
        setError('Could not save website content.');
      } else {
        setSavedMsg('Live homepage banners and editorial copy updated.');
      }
    } catch {
      setError('Network error saving content.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">
            Homepage Banner &amp; Content CMS
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Edit announcement banners, hero copy &amp; photography, gift hamper studio highlights,
            and store story sections live.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
        >
          {saving ? 'Publishing...' : 'Publish Changes'}
        </button>
      </header>

      {savedMsg && (
        <div className="p-3 rounded-sm bg-success-container text-success flex items-center gap-2 font-body text-body-sm">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      )}
      {error && <p className="text-body-sm text-error">{error}</p>}

      {/* Announcement Bar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm">Top Announcement Bar</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Shipping Notice Text</span>
            <input
              type="text"
              value={content.announcement.leftText}
              onChange={(e) =>
                setContent({
                  ...content,
                  announcement: { ...content.announcement, leftText: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Festive Promo Banner</span>
            <input
              type="text"
              value={content.announcement.promoText}
              onChange={(e) =>
                setContent({
                  ...content,
                  announcement: { ...content.announcement, promoText: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
        </div>
      </section>

      {/* Hero Section */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm">Homepage Hero Section</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Eyebrow Badge</span>
            <input
              type="text"
              value={content.hero.eyebrow}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, eyebrow: e.target.value } })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Hero Headline</span>
            <input
              type="text"
              value={content.hero.headline}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, headline: e.target.value } })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-label-md">Hero Subtitle</span>
            <textarea
              rows={2}
              value={content.hero.subtitle}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, subtitle: e.target.value } })
              }
              className="rounded-sm border border-outline-variant bg-surface p-3 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Primary Button Label</span>
            <input
              type="text"
              value={content.hero.primaryCtaText}
              onChange={(e) =>
                setContent({
                  ...content,
                  hero: { ...content.hero, primaryCtaText: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Secondary Button Label</span>
            <input
              type="text"
              value={content.hero.secondaryCtaText}
              onChange={(e) =>
                setContent({
                  ...content,
                  hero: { ...content.hero, secondaryCtaText: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <img
            src={content.hero.image}
            alt="Hero preview"
            className="w-32 h-20 object-cover rounded-sm border border-outline-variant bg-soft-beige"
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm border border-outline-variant bg-surface cursor-pointer font-label text-label-sm">
            <Upload className="w-4 h-4" />
            <span>Upload New Hero Banner</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadBannerImage(e, 'hero')}
              className="sr-only"
            />
          </label>
        </div>
      </section>

      {/* Gift Hamper Band & Store Story */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm">Gift Hamper Studio &amp; Store Story</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Gift Hamper Section Title</span>
            <input
              type="text"
              value={content.giftBoxBand.headline}
              onChange={(e) =>
                setContent({
                  ...content,
                  giftBoxBand: { ...content.giftBoxBand, headline: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Atelier Story Headline</span>
            <input
              type="text"
              value={content.atelierStory.headline}
              onChange={(e) =>
                setContent({
                  ...content,
                  atelierStory: { ...content.atelierStory, headline: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-label-md">Gift Hamper Description</span>
            <textarea
              rows={2}
              value={content.giftBoxBand.description}
              onChange={(e) =>
                setContent({
                  ...content,
                  giftBoxBand: { ...content.giftBoxBand, description: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface p-3 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-label-md">Atelier Story Copy</span>
            <textarea
              rows={2}
              value={content.atelierStory.paragraph1}
              onChange={(e) =>
                setContent({
                  ...content,
                  atelierStory: { ...content.atelierStory, paragraph1: e.target.value },
                })
              }
              className="rounded-sm border border-outline-variant bg-surface p-3 text-body-sm"
            />
          </label>
        </div>
      </section>
    </form>
  );
}
