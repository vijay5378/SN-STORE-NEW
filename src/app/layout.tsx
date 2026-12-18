import type { Metadata } from 'next';
import { Cormorant_Garamond, DM_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/components/store/StoreContext';
import { BackToTop } from '@/components/store/BackToTop';
import { WebMcpTools } from '@/components/store/WebMcpTools';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://favored-mintcream-tarsier-61.hostingersite.com'),
  alternates: {
    canonical: '/',
  },
  title: {
    default: 'SN STORE — Discover Things You\'ll Love.',
    template: '%s | SN STORE',
  },
  description:
    'Explore a delightful collection of anime collectibles, character merchandise, stylish jewellery, accessories and thoughtfully curated gift hampers across India.',
  keywords: [
    'SN STORE',
    'anime figures India',
    'anime character merchandise',
    'posters room decor',
    'stylish jewellery India',
    'curated gift hampers India',
    'personalised gifts India',
    'build your own gift hamper',
  ],
  openGraph: {
    title: 'SN STORE — Discover Things You\'ll Love.',
    description:
      'Anime collectibles, character merchandise, stylish jewellery, accessories, and thoughtfully curated gift hampers across India.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'SN STORE',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${cormorant.variable} ${dmSans.variable}`}
    >
      <body className="bg-surface text-on-surface font-body antialiased selection:bg-blush-pink selection:text-deep-brown">
        <StoreProvider>
          <WebMcpTools />
          {children}
          <BackToTop />
        </StoreProvider>
      </body>
    </html>
  );
}
