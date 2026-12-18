import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StoreShell } from '@/components/store/StoreShell';

export const dynamic = 'force-dynamic';

const POLICIES: Record<
  string,
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  shipping: {
    title: 'Shipping & Delivery Policy',
    subtitle: 'Pan-India dispatch from our studio.',
    sections: [
      {
        heading: 'Dispatch Timeline',
        body: 'All ready-to-ship anime collectibles, rings, earrings, bracelets, and gift hampers are packed carefully and dispatched within 24–48 business hours. Custom-built gift hampers and personalised pieces require 1 additional studio day for finishing.',
      },
      {
        heading: 'Shipping Rates & Free Shipping',
        body: 'We offer complimentary shipping across India on orders of ₹699 and above. Orders below ₹699 carry a flat ₹69 pan-India shipping fee.',
      },
      {
        heading: 'Order Verification & Tracking',
        body: 'Every submitted order generates a unique Order ID so you can track live progress (Order Placed → Confirmed → Processing → Shipped → Out for Delivery → Delivered).',
      },
    ],
  },
  cancellation: {
    title: 'Cancellation Policy',
    subtitle: 'When and how an order can be cancelled before dispatch.',
    sections: [
      {
        heading: 'Before Dispatch',
        body: 'Orders may be cancelled prior to shipment confirmation by contacting our studio team on WhatsApp or care@snstore.in with your Order ID.',
      },
      {
        heading: 'After Dispatch & Custom Orders',
        body: 'Once an order moves into Shipped or Out for Delivery, or once a custom/personalised gift hamper is assembled, cancellations are no longer possible.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How SN STORE protects your personal details and gifting notes.',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect only the customer contact, delivery address, delivery instructions, and optional gift message details necessary to fulfil your order and provide shipment tracking.',
      },
      {
        heading: 'Data Security & Grievance Contact',
        body: 'We never sell or rent customer phone numbers, addresses, or gift messages. For privacy requests or data concerns under Indian law, contact our Grievance Officer ([Grievance Officer Name Placeholder]) at care@snstore.in.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Guidelines governing purchases on SN STORE, India.',
    sections: [
      {
        heading: 'Pricing & Currency',
        body: 'All prices displayed on SN STORE are in Indian Rupees (INR) and are inclusive of applicable taxes.',
      },
      {
        heading: 'No Return & No Refund Policy (Subject to Applicable Law)',
        body: 'SN STORE follows a strict No Return and No Refund policy for change of mind or incorrect personal selection. Customers are requested to carefully review product descriptions, dimensions, and images before ordering. If an item arrives damaged, defective, or incorrect, please contact care@snstore.in or WhatsApp support within 48 hours of delivery with unboxing photos for prompt resolution. Nothing in this policy limits or waives any non-excludable statutory rights available under the Indian Consumer Protection Act.',
      },
      {
        heading: 'Seller & Grievance Information (India E-Commerce Disclosure)',
        body: 'Seller: SN STORE ([Registered Legal Entity / Proprietor Name Placeholder]), WZ-1607, Nangal Raya, New Delhi - 110046. Customer & Grievance Support: care@snstore.in · +91 98204 11220 (Mon–Sat, 10 AM – 7 PM IST).',
      },
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pol = POLICIES[slug];
  return { title: pol ? pol.title : 'Policy' };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        <div>
          <p className="font-label text-label-md text-primary uppercase tracking-wider mb-1">
            SN STORE Policies
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface mb-2">{policy.title}</h1>
          <p className="font-body text-body-md text-on-surface-variant">{policy.subtitle}</p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          {policy.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-headline text-headline-sm text-on-surface mb-1">{sec.heading}</h2>
              <p className="font-body text-body-md text-on-surface-variant">{sec.body}</p>
            </section>
          ))}
        </div>

        <div className="flex gap-gutter-md">
          <Link href="/shop" className="font-label text-label-md text-primary underline">
            Back to Shop
          </Link>
          <Link href="/contact" className="font-label text-label-md text-on-surface underline">
            Contact Support
          </Link>
        </div>
      </div>
    </StoreShell>
  );
}
