import type { Metadata } from 'next';
import Link from 'next/link';
import { StoreShell } from '@/components/store/StoreShell';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'FAQs & Store Guide',
  description:
    'Frequently asked questions about SN STORE anime collectibles, jewellery, Build Your Own Gift Hamper, order status, and shipping across India.',
};

const FAQS = [
  {
    q: 'What kind of products does SN STORE offer?',
    a: 'SN STORE curates a wide multi-category collection across Anime Figures & Collectibles, Anime Character Merchandise, Posters & Room Decor, stylish anti-tarnish Jewellery, chic Accessories, ready-to-gift Hampers, and Personalised Gifts.',
  },
  {
    q: 'How do checkout and order confirmation work right now?',
    a: 'You can complete your checkout online to reserve your items and generate your unique Order ID immediately. While our automated payment gateway is being finalised, submitted orders remain marked as Payment Pending (Unpaid) and our studio team coordinates order confirmation with you directly.',
  },
  {
    q: 'Can I include a personalised message card with my order?',
    a: 'Yes! Every order and custom gift hamper supports a complimentary personalised message. Our studio team includes your message card neatly tucked inside your parcel.',
  },
  {
    q: 'How long does shipping take?',
    a: 'Orders dispatch from our Mumbai studio within 24–48 hours (Mon–Sat). Metro cities typically receive delivery in 2–4 business days; other Indian locations take 4–6 business days. Shipping is free above ₹699.',
  },
  {
    q: 'Can I customise what goes inside a Gift Hamper?',
    a: 'Yes! Visit our Build Your Own Gift Hamper studio to choose your hamper style, mix products across anime merch, jewellery, accessories and gifts, add special extras, select gift packaging, and add a personal message with live pricing.',
  },
  {
    q: 'Do you accept returns or offer refunds?',
    a: 'SN STORE follows a No Return and No Refund policy for change of mind, so please review product descriptions and details carefully before placing an order. However, if a product arrives damaged, defective, or incorrect, please contact snstore590@gmail.com or WhatsApp support within 48 hours with unboxing photos—applicable statutory rights under Indian consumer protection law always apply.',
  },
];

export default function FaqPage() {
  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
            Studio Guide
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface mb-2">
            Frequently Asked Questions
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Everything you need to know about our collectibles, jewellery, personalised gift
            hampers, order tracking, and pan-India delivery.
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant px-gutter-lg">
          {FAQS.map((item, idx) => (
            <details key={idx} open={idx === 0} className="py-gutter-md">
              <summary className="font-title text-title-md text-on-surface cursor-pointer">
                {item.q}
              </summary>
              <p className="font-body text-body-md text-on-surface-variant mt-2">{item.a}</p>
            </details>
          ))}
        </div>

        <div className="bg-blush-pink border border-outline-variant rounded-md p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-primary-container">
              Still have a question?
            </h2>
            <p className="font-body text-body-sm text-on-primary-container">
              Write to our Mumbai studio for bespoke gifting help.
            </p>
          </div>
          <Link
            href="/contact"
            className="px-5 py-2.5 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
          >
            Contact Studio
          </Link>
        </div>
      </div>
    </StoreShell>
  );
}
