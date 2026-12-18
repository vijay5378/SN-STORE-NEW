'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Heart, Minus, Plus, ShieldCheck, Star, Truck } from 'lucide-react';
import { WhatsAppIcon } from '@/components/icons/SocialIcons';
import { formatDate, formatINR, getProductImageAlt, isValidIndianPin } from '@/lib/format';
import { buildProductWhatsAppMessage, buildWhatsAppUrl } from '@/lib/social';
import type { Product, Review } from '@/lib/types';
import { RecentlyViewedSection } from './RecentlyViewedSection';
import { useStore } from './StoreContext';

export function ProductDetailClient({
  product,
  initialReviews,
  freeShippingThreshold,
  whatsappNumber,
}: {
  product: Product;
  initialReviews: Review[];
  freeShippingThreshold: number;
  whatsappNumber: string;
}) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isInWishlist } = useStore();
  const images = product.images.length > 0 ? product.images : ['/images/hero-multi-category.jpg'];
  const altText = getProductImageAlt(product.slug, product.name);

  const [mainImage, setMainImage] = useState(images[0]);
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants[0]?.name || 'Standard Finish'
  );
  const [qty, setQty] = useState(1);
  const [giftNote, setGiftNote] = useState('');
  const [pin, setPin] = useState('');
  const [pinMessage, setPinMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revOrder, setRevOrder] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revFeedback, setRevFeedback] = useState('');
  const [revIsError, setRevIsError] = useState(false);

  const wishlisted = isInWishlist(product.id);
  const outOfStock = product.stock <= 0;

  function checkDeliveryPin() {
    if (!isValidIndianPin(pin)) {
      setPinMessage({
        ok: false,
        text: 'Please enter a valid 6-digit Indian PIN code (e.g. 400050).',
      });
      return;
    }
    setPinMessage({
      ok: true,
      text: `Delivery available to ${pin.trim()} · Estimated 3–5 business days across India`,
    });
  }

  function handleAddToBag(buyNow = false) {
    addToCart(
      {
        itemType: 'product',
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        variant: selectedVariant,
        image: images[0],
        unitPrice: product.price,
        quantity: qty,
        personalisationNote: giftNote.trim(),
      },
      !buyNow
    );
    if (buyNow) {
      router.push('/checkout');
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setRevSubmitting(true);
    setRevFeedback('');
    setRevIsError(false);
    try {
      const res = await fetch(`/api/products/${product.slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: revName,
          customerCity: revCity,
          orderNumber: revOrder,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (!res.ok || !data.review) {
        setRevIsError(true);
        setRevFeedback(data.error || 'Could not submit review.');
      } else {
        setReviews((prev) => [data.review!, ...prev]);
        setRevName('');
        setRevCity('');
        setRevOrder('');
        setRevTitle('');
        setRevComment('');
        setRevIsError(false);
        setRevFeedback('Thank you! Your Verified Delivery review has been published.');
      }
    } catch {
      setRevIsError(true);
      setRevFeedback('Network error submitting review.');
    } finally {
      setRevSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-section-md">
      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 grid grid-cols-12 gap-gutter-md">
          <div className="col-span-2 flex flex-col gap-gutter-sm">
            {images.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setMainImage(src)}
                aria-label={`View image ${idx + 1}`}
                className={`aspect-[3/4] rounded-sm overflow-hidden border transition-colors ${
                  mainImage === src
                    ? 'border-2 border-primary'
                    : 'border-outline-variant hover:border-primary'
                }`}
              >
                <img src={src} alt={`${altText} — angle ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
          <div className="col-span-10 rounded-md overflow-hidden border border-outline-variant bg-soft-beige">
            <img
              src={mainImage}
              alt={altText}
              loading="lazy"
              className={
                /\/images\/sn-ring-/.test(mainImage)
                  ? 'w-full h-auto block'
                  : 'w-full aspect-[3/4] object-cover'
              }
            />
          </div>
        </div>

        {/* Details */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-gutter-sm">
              {product.badge && (
                <span className="inline-flex px-2.5 py-0.5 rounded-full bg-blush-pink text-on-primary-container font-label text-label-md">
                  {product.badge}
                </span>
              )}
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                  outOfStock
                    ? 'bg-error-container text-error'
                    : product.stock <= product.low_stock_threshold
                      ? 'bg-warning-container text-warning'
                      : 'bg-success-container text-success'
                }`}
              >
                {outOfStock
                  ? 'Sold Out'
                  : product.stock <= product.low_stock_threshold
                    ? `Only ${product.stock} left`
                    : 'In Stock · Ready to Ship'}
              </span>
            </div>

            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface mb-gutter-xs">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3">
              <p className="font-title text-title-lg text-on-surface tabular-nums">
                {formatINR(product.price)}
              </p>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <>
                  <p className="font-body text-body-md text-on-surface-variant line-through tabular-nums">
                    {formatINR(product.compare_at_price)}
                  </p>
                  <span className="px-2 py-0.5 rounded-full bg-blush-pink text-primary font-label text-label-sm">
                    {Math.round(
                      ((product.compare_at_price - product.price) / product.compare_at_price) * 100
                    )}
                    % OFF
                  </span>
                </>
              )}
              <span className="font-body text-body-sm text-on-surface-variant">
                Inclusive of all taxes
              </span>
            </div>
          </div>

          <p className="font-body text-body-md text-on-surface-variant">{product.description}</p>

          {/* Finish / Variant Selector */}
          {product.variants.length > 0 && (
            <div>
              <p className="font-label text-label-md text-on-surface mb-gutter-xs">
                Finish / Option: <span className="text-primary">{selectedVariant}</span>
              </p>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {product.variants.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => setSelectedVariant(v.name)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                      selectedVariant === v.name
                        ? 'border-2 border-primary bg-surface-container-lowest text-on-surface'
                        : 'border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-outline-variant"
                      style={{ backgroundColor: v.colorHex }}
                    />
                    <span>{v.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Personalised Gift Note / Engraving */}
          <div>
            <label
              htmlFor="pdp-gift-note"
              className="block font-label text-label-md text-on-surface mb-gutter-xs"
            >
              {product.is_personalisable
                ? 'Personalised Engraving / Handwritten Gift Message (Optional)'
                : 'Add a Free Handwritten Gift Note (Optional)'}
            </label>
            <input
              id="pdp-gift-note"
              type="text"
              maxLength={180}
              value={giftNote}
              onChange={(e) => setGiftNote(e.target.value)}
              placeholder={
                product.is_personalisable
                  ? 'e.g. Initials "A.S." or a birthday note for the keepsake card'
                  : 'Add a thoughtful gift message for the ribboned box...'
              }
              className="w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          {/* Quantity & Primary Actions */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
              <div className="inline-flex items-center border border-outline-variant rounded-sm bg-surface-container-lowest">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 py-2.5 text-on-surface hover:bg-surface-container-low"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 py-2.5 font-label text-label-lg tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="px-3 py-2.5 text-on-surface hover:bg-surface-container-low"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => handleAddToBag(false)}
                className="flex-1 py-3 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-45 font-label text-label-lg transition-colors duration-state-change"
              >
                {outOfStock ? 'Out of Stock' : 'Add to Bag'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
                className={`w-11 h-11 rounded-sm border flex items-center justify-center transition-colors ${
                  wishlisted
                    ? 'border-primary bg-blush-pink text-primary'
                    : 'border-outline-variant bg-surface-container-lowest hover:bg-blush-pink'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-primary' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => handleAddToBag(true)}
              className="w-full py-3 rounded-sm border border-deep-brown bg-blush-pink text-on-primary-container hover:bg-soft-lavender disabled:opacity-45 font-label text-label-lg transition-colors duration-state-change"
            >
              Buy Now · Express Checkout
            </button>

            <a
              href={buildWhatsAppUrl(
                whatsappNumber,
                buildProductWhatsAppMessage({
                  productName: product.name,
                  sku: product.sku,
                  variant: selectedVariant,
                })
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-sm border border-outline-variant bg-surface-container-lowest hover:border-primary text-on-surface font-label text-label-lg inline-flex items-center justify-center gap-2 transition-colors duration-state-change"
            >
              <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
              <span>Enquire on WhatsApp</span>
            </a>
          </div>

          {/* Delivery PIN Code Checker */}
          <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <p className="font-label text-label-md text-on-surface flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              <span>Check Pan-India Delivery &amp; Dispatch</span>
            </p>
            <div className="flex gap-gutter-xs">
              <input
                type="text"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN code (e.g. 400050)"
                className="flex-1 rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={checkDeliveryPin}
                className="px-4 py-2 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
              >
                Check
              </button>
            </div>
            <p
              className={`font-body text-body-sm ${
                pinMessage ? (pinMessage.ok ? 'text-success' : 'text-error') : 'text-success'
              }`}
            >
              {pinMessage
                ? pinMessage.text
                : `Dispatched within 24–48 hours · Free shipping above ${formatINR(freeShippingThreshold)}`}
            </p>
          </div>

          {/* Specifications, Care & Returns Accordions */}
          <div className="border-t border-outline-variant divide-y divide-outline-variant">
            <details open className="py-gutter-sm">
              <summary className="font-title text-title-md text-on-surface cursor-pointer">
                Product Specifications
              </summary>
              <ul className="mt-2 font-body text-body-sm text-on-surface-variant flex flex-col gap-1">
                {product.materials && <li>Materials: {product.materials}</li>}
                {product.dimensions && <li>Dimensions: {product.dimensions}</li>}
                <li>Packaging: {product.care_instructions?.includes('gift pouch') ? 'Comes in a gift pouch' : 'SN STORE keepsake packaging'}</li>
                <li>SKU: {product.sku}</li>
              </ul>
            </details>
            <details className="py-gutter-sm">
              <summary className="font-title text-title-md text-on-surface cursor-pointer">
                Care &amp; Handling Instructions
              </summary>
              <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                {product.care_instructions ||
                  'Comes in a gift pouch. Keep dry and store safely after wear.'}
              </p>
            </details>
            <details className="py-gutter-sm">
              <summary className="font-title text-title-md text-on-surface cursor-pointer">
                Shipping &amp; No Return / No Refund Policy
              </summary>
              <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                SN STORE follows a <strong>No Return &amp; No Refund</strong> policy for change of
                mind — please review descriptions carefully before ordering. If an item arrives
                damaged, defective, or incorrect, contact support within 48 hours with unboxing
                photos. Statutory rights under Indian consumer protection law apply. See{' '}
                <Link href="/policies/shipping" className="text-primary underline">
                  Shipping Policy
                </Link>{' '}
                &amp;{' '}
                <Link href="/policies/terms" className="text-primary underline">
                  Terms &amp; Conditions
                </Link>
                .
              </p>
            </details>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="pt-section-sm border-t border-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div>
            <p className="font-label text-label-md text-primary uppercase tracking-wider">
              Customer Impressions
            </p>
            <h2 className="font-headline text-headline-md text-on-surface">
              Verified Reviews ({reviews.length})
            </h2>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
              <p className="font-body text-body-md text-on-surface-variant">
                Verified customer reviews appear here once delivered orders are reviewed. Never
                fabricated or pre-filled for unpurchased items.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-rose-gold">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-rose-gold" />
                      ))}
                    </div>
                    {rev.is_verified_purchase && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-success font-label text-label-sm">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified Delivery</span>
                      </span>
                    )}
                  </div>
                  {rev.title && (
                    <h3 className="font-editorial text-editorial-md text-on-surface">{rev.title}</h3>
                  )}
                  <p className="font-body text-body-md text-on-surface-variant">{rev.comment}</p>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {rev.customer_name}
                    {rev.customer_city ? ` · ${rev.customer_city}` : ''} · {formatDate(rev.created_at)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Submit Review Form */}
        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div>
            <h3 className="font-headline text-headline-sm text-on-surface">
              Leave a Verified Review
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Reviews are restricted to delivered SN STORE orders—enter your delivered Order #
              below.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <input
              type="text"
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Your Name *"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm focus:border-primary focus:outline-none"
            />
            <input
              type="text"
              value={revCity}
              onChange={(e) => setRevCity(e.target.value)}
              placeholder="City (e.g. Mumbai)"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <input
              type="text"
              required
              value={revOrder}
              onChange={(e) => setRevOrder(e.target.value)}
              placeholder="Delivered Order # * (e.g. SN-2048)"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm uppercase focus:border-primary focus:outline-none"
            />
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              aria-label="Rating"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm focus:border-primary focus:outline-none"
            >
              <option value={5}>5 Stars — Adore it</option>
              <option value={4}>4 Stars — Very nice</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Okay</option>
              <option value={1}>1 Star — Needs improvement</option>
            </select>
          </div>

          <input
            type="text"
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="Headline (optional)"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm focus:border-primary focus:outline-none"
          />

          <textarea
            required
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Share how the finish, packaging, or gifting experience felt..."
            className="rounded-sm border border-outline-variant bg-surface p-3 text-body-sm focus:border-primary focus:outline-none"
          />

          <button
            type="submit"
            disabled={revSubmitting}
            className="py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md transition-colors"
          >
            {revSubmitting ? 'Publishing...' : 'Submit Review'}
          </button>

          {revFeedback && (
            <p
              className={`font-body text-body-sm flex items-center gap-1.5 ${
                revIsError ? 'text-error' : 'text-success'
              }`}
            >
              {!revIsError && <Check className="w-4 h-4 shrink-0" />}
              <span>{revFeedback}</span>
            </p>
          )}
        </form>
      </section>

      <RecentlyViewedSection currentProduct={product} />
    </div>
  );
}
