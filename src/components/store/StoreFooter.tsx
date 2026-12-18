import Link from 'next/link';
import { InstagramIcon, WhatsAppIcon } from '@/components/icons/SocialIcons';
import { buildWhatsAppUrl, formatWhatsAppDisplayNumber } from '@/lib/social';
import type { StoreSettings } from '@/lib/types';

export function StoreFooter({ settings }: { settings: StoreSettings }) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    settings.whatsappWelcomeMessage
  );
  const whatsappDisplay = formatWhatsAppDisplayNumber(settings.whatsappNumber);
  return (
    <footer
      id="footer"
      className="bg-deep-brown text-warm-ivory pt-section-md pb-24 md:pb-gutter-xl no-print"
    >
      <div className="max-w-7xl mx-auto px-gutter-lg grid grid-cols-1 md:grid-cols-4 gap-gutter-xl pb-gutter-xl border-b border-on-surface-variant">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-headline text-headline-sm text-warm-ivory">
            {settings.storeName}
          </span>
          <p className="font-body text-body-sm text-blush-pink">{settings.tagline}</p>
          <p className="font-body text-body-sm text-soft-beige">
            Curated anime collectibles, adjustable rings, earrings, bracelets, personalised gifts,
            and curated gift hampers dispatched pan-India.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Follow SN STORE on Instagram (${settings.instagramUsername})`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-on-surface-variant/60 text-warm-ivory hover:border-blush-pink hover:text-blush-pink transition-colors duration-state-change font-label text-label-md"
            >
              <InstagramIcon className="w-4 h-4" />
              <span>{settings.instagramUsername}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chat with SN STORE on WhatsApp (${whatsappDisplay})`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-on-surface-variant/60 text-warm-ivory hover:border-blush-pink hover:text-blush-pink transition-colors duration-state-change font-label text-label-md"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>WhatsApp Studio</span>
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-label text-label-md uppercase tracking-wider text-blush-pink mb-gutter-md">
            Shop
          </h3>
          <ul className="flex flex-col gap-gutter-xs">
            <li>
              <Link href="/shop" className="font-body text-body-sm text-warm-ivory hover:text-blush-pink">
                Shop All
              </Link>
            </li>
            <li>
              <Link
                href="/collections/newly-launched"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Newly Launched
              </Link>
            </li>
            <li>
              <Link
                href="/collections/rings"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Rings
              </Link>
            </li>
            <li>
              <Link
                href="/collections/anime"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Anime
              </Link>
            </li>
            <li>
              <Link
                href="/collections/earrings"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Earrings
              </Link>
            </li>
            <li>
              <Link
                href="/collections/bracelets"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Bracelets
              </Link>
            </li>
            <li>
              <Link
                href="/collections/gift-hampers"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Gift Hampers
              </Link>
            </li>
            <li>
              <Link
                href="/collections/personalised-gifts"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Personalised Gifts
              </Link>
            </li>
            <li>
              <Link
                href="/build-gift-hamper"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Build Your Own Gift Hamper
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-label text-label-md uppercase tracking-wider text-blush-pink mb-gutter-md">
            Customer Care
          </h3>
          <ul className="flex flex-col gap-gutter-xs">
            <li>
              <Link
                href="/account"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                My Account
              </Link>
            </li>
            <li>
              <Link
                href="/track-order"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Track Your Order
              </Link>
            </li>
            <li>
              <Link
                href="/about"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                About SN STORE
              </Link>
            </li>
            <li>
              <Link
                href="/contact"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Contact Us
              </Link>
            </li>
            <li>
              <Link
                href="/faq"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                FAQs &amp; Store Guide
              </Link>
            </li>
            <li>
              <Link
                href="/policies/shipping"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Shipping &amp; Delivery Policy
              </Link>
            </li>
            <li>
              <Link
                href="/policies/cancellation"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Cancellation Policy
              </Link>
            </li>
            <li>
              <Link
                href="/policies/privacy"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link
                href="/policies/terms"
                className="font-body text-body-sm text-warm-ivory hover:text-blush-pink"
              >
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-label text-label-md uppercase tracking-wider text-blush-pink mb-gutter-md">
            Studio Support
          </h3>
          <p className="font-body text-body-sm text-warm-ivory">{settings.supportEmail}</p>
          <p className="font-body text-body-sm text-soft-beige mt-1">
            {settings.supportPhone} ({settings.supportHours})
          </p>
          <p className="font-body text-body-sm text-soft-beige mt-1">{settings.studioAddress}</p>
          <div className="flex flex-wrap items-center gap-3 pt-gutter-sm">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-warm-ivory hover:text-blush-pink transition-colors duration-state-change"
            >
              <InstagramIcon className="w-4 h-4" />
              <span>{settings.instagramUsername}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-warm-ivory hover:text-blush-pink transition-colors duration-state-change"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>{whatsappDisplay}</span>
            </a>
          </div>
          <p className="font-label text-label-md text-blush-pink pt-gutter-sm">
            Gift-Ready Packaging · Pan-India Dispatch
          </p>
          <p className="font-body text-body-sm text-soft-beige">
            No Return &amp; No Refund Policy (damaged/defective items assisted within 48 hrs,
            subject to Indian consumer law).
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-gutter-lg pt-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
        <p className="font-body text-body-sm text-soft-beige">
          © 2026 {settings.storeName}. All rights reserved.
        </p>
        <div className="flex items-center gap-gutter-md">
          <Link href="/admin" className="font-label text-label-md text-blush-pink hover:underline">
            Admin Portal
          </Link>
          <Link
            href="/policies/privacy"
            className="font-label text-label-md text-soft-beige hover:text-blush-pink"
          >
            Privacy Policy
          </Link>
          <Link
            href="/policies/terms"
            className="font-label text-label-md text-soft-beige hover:text-blush-pink"
          >
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
