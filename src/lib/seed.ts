import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth';
import { ensureCatalogueHierarchyAndSampleProducts } from './catalogue-migration';
import { registerSeeder } from './db';
import type { AdminPermission, SiteContent, StoreSettings } from './types';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  announcement: {
    leftText: 'Free shipping across India on orders above ₹699 · Gift-ready hamper packaging on every order',
    promoText: 'Studio Offer: Extra 10% off hampers & collectibles with code MEMORIES10',
    promoCode: 'MEMORIES10',
  },
  hero: {
    eyebrow: 'Curated Lifestyle, Anime & Gifting Store',
    headline: 'Discover Things You\'ll Love.',
    subtitle:
      'Explore a delightful collection of anime collectibles, character merchandise, stylish jewellery, accessories and thoughtfully curated gift hampers. Find something special for yourself or someone you love.',
    primaryCtaText: 'Shop Collection',
    primaryCtaHref: '/shop',
    secondaryCtaText: 'Build Your Own Gift Hamper',
    secondaryCtaHref: '/build-gift-hamper',
    image: '/images/hero-multi-category.jpg',
    highlights: [
      { title: 'Gift-Ready', subtitle: 'Ribboned gift hampers' },
      { title: '24–48 Hr', subtitle: 'Pan-India dispatch' },
      { title: 'Personalised', subtitle: 'Custom cards & keepsakes' },
    ],
  },
  giftBoxBand: {
    eyebrow: 'Gift Hamper Studio',
    headline: 'Build Your Own Gift Hamper',
    description:
      'Create a personalised gift hamper filled with your favourite products and special surprises — combine anime merchandise, jewellery, accessories, extras, gift packaging, and a custom message.',
    image: '/images/gift-hamper-studio.jpg',
    ctaText: 'Build Your Own Gift Hamper',
  },
  collections: [
    {
      title: 'Anime Collection',
      subtitle: 'Figures & Character Merch',
      description:
        'Stylized chibi figures, pastel enamel pin sets, and acrylic desk standees crafted for collectors.',
      ctaText: 'Explore Anime',
      href: '/collections/anime',
      image: '/images/anime-figures-collectibles.jpg',
      bgClass: 'bg-soft-lavender',
    },
    {
      title: 'Rings, Earrings & Bracelets',
      subtitle: 'Everyday Styling',
      description:
        'Gold-tone ₹100 adjustable rings, anti-tarnish hoops, pearl studs, and rose-gold bracelets.',
      ctaText: 'Explore Rings',
      href: '/collections/rings',
      image: '/images/sn-ring-01.jpg',
      bgClass: 'bg-blush-pink',
    },
    {
      title: 'Gift Hampers & Personalised Gifts',
      subtitle: 'Thoughtful Surprises',
      description:
        'Ready-to-gift hampers and custom Keepsake Hampers (₹1,499) wrapped with greeting cards and personal messages.',
      ctaText: 'Personalise a Gift',
      href: '/collections/personalised-gifts',
      image: '/images/hamper-personalised-box.jpg',
      bgClass: 'bg-soft-beige',
    },
  ],
  atelierStory: {
    eyebrow: 'Our Store Story',
    headline: 'A Modern Store for Anime, Jewellery & Thoughtful Gifting',
    paragraph1:
      'SN STORE brings together pastel anime figurines, character merchandise, everyday rings, earrings, bracelets, and build-your-own gift hampers under one calm roof.',
    paragraph2:
      'Every order is inspected by hand in our Indian studio, nestled into ribboned keepsake hamper packaging with heartfelt greeting cards, and dispatched pan-India within 24–48 hours.',
    ctaText: 'Explore Newly Launched',
    image: '/images/atelier-story.jpg',
  },
  gallery: {
    handle: '@sn_store59',
    headline: 'Curated Highlights From SN STORE',
    subtitle:
      'Anime collectibles, ₹100 adjustable rings, everyday jewellery, and custom gift hampers photographed in warm studio daylight.',
    images: [
      {
        src: '/images/sn-ring-01.jpg',
        alt: 'SN STORE gold twin bead open ring set in cream ceramic dish',
        caption: 'Adjustable Rings · ₹100',
      },
      {
        src: '/images/anime-figures-collectibles.jpg',
        alt: 'SN STORE chibi anime figure collectible on cream travertine pedestal',
        caption: 'Anime Collectibles',
      },
      {
        src: '/images/anime-character-merch.jpg',
        alt: 'SN STORE enamel pins, standee, and pastel character merchandise',
        caption: 'Anime Character Merch',
      },
      {
        src: '/images/gift-hamper-studio.jpg',
        alt: 'SN STORE custom personalised gift hamper with figurine, jewellery, and card',
        caption: 'Custom Gift Hampers',
      },
    ],
  },
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'SN STORE',
  tagline: 'Discover Things You\'ll Love.',
  supportEmail: 'snstore590@gmail.com',
  supportPhone: '+91 98204 11220',
  supportHours: 'Mon–Sat, 10 AM – 7 PM IST',
  studioAddress: 'WZ-1607, Nangal Raya, New Delhi - 110046',
  freeShippingThreshold: 699,
  standardShippingFee: 69,
  razorpayEnabled: false,
  razorpaySandboxMode: false,
  gstIncludedNote: 'Inclusive of all taxes',
  instagramUsername: '@sn_store59',
  instagramUrl: 'https://www.instagram.com/sn_store59/',
  whatsappNumber: '8882753576',
  whatsappWelcomeMessage:
    'Hello SN STORE! I would love to explore your anime collectibles, jewellery, accessories and curated gift hampers.',
  whatsappSupportMessage: 'Hello SN STORE Support! I need help with my order or enquiry.',
};

interface SeedProductSpec {
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  low_stock_threshold: number;
  short_description: string;
  description: string;
  materials: string;
  dimensions: string;
  care_instructions: string;
  variants: { name: string; colorHex: string; skuSuffix: string }[];
  images: string[];
  badge: string;
  is_bestseller: number;
  is_new_arrival: number;
  is_personalisable: number;
  is_gift_box_eligible: number;
  is_demo_inventory?: number;
  sales_count: number;
}

const TARGET_CATEGORIES = [
  {
    name: 'Newly Launched',
    slug: 'newly-launched',
    description: 'Latest studio releases, trending drops, and fresh arrivals.',
    image: '/images/sn-ring-06.jpg',
    starting_price: 100,
    sort_order: 1,
  },
  {
    name: 'Rings',
    slug: 'rings',
    description: 'Gold-tone adjustable rings packaged in a gift pouch — ₹100 each.',
    image: '/images/sn-ring-01.jpg',
    starting_price: 100,
    sort_order: 2,
  },
  {
    name: 'Anime',
    slug: 'anime',
    description: 'Anime chibi collectibles, character enamel pins, standees, and pouches.',
    image: '/images/anime-figures-collectibles.jpg',
    starting_price: 399,
    sort_order: 3,
  },
  {
    name: 'Earrings',
    slug: 'earrings',
    description: 'Lightweight sculpted hoops, freshwater pearl studs, and floral drops.',
    image: '/images/earrings-golden-hoops.jpg',
    starting_price: 249,
    sort_order: 4,
  },
  {
    name: 'Bracelets',
    slug: 'bracelets',
    description: 'Rose gold slider chains, charm bracelets, and delicate everyday wristwear.',
    image: '/images/bracelets-rose-gold.jpg',
    starting_price: 299,
    sort_order: 5,
  },
  {
    name: 'Gift Hampers',
    slug: 'gift-hampers',
    description: 'Ready-to-gift multi-category hampers wrapped with satin ribbon & cards.',
    image: '/images/hamper-birthday-blush.jpg',
    starting_price: 799,
    sort_order: 6,
  },
  {
    name: 'Personalised Gifts',
    slug: 'personalised-gifts',
    description: 'Engraved lockets, pendant necklaces, and custom gift hampers with personal notes.',
    image: '/images/hamper-personalised-box.jpg',
    starting_price: 499,
    sort_order: 7,
  },
];

const MULTI_CATEGORY_PRODUCTS: SeedProductSpec[] = [
  {
    name: 'Sakura Spirit Chibi Collectible Figure',
    slug: 'sakura-spirit-chibi-figure',
    sku: 'SN-ANF-01',
    categorySlug: 'anime-figures-collectibles',
    price: 999,
    compare_at_price: 1249,
    stock: 18,
    low_stock_threshold: 4,
    short_description: 'Hand-finished pastel sakura chibi desk figure with detachable base.',
    description:
      'Sculpted matte-finish pastel collectible figurine standing 12cm tall on a warm cream display pedestal. Ideal for study desks, bookshelves, and anime gift hampers.',
    materials: 'High-grade matte PVC & ABS display stand',
    dimensions: '12 cm height · 7.5 cm base diameter',
    care_instructions: 'Dust lightly with a dry soft brush; keep away from direct harsh heat.',
    variants: [
      { name: 'Blush Sakura Edition', colorHex: '#F6DDE5', skuSuffix: 'BS' },
      { name: 'Soft Lavender Edition', colorHex: '#E7DDF5', skuSuffix: 'SL' },
    ],
    images: ['/images/anime-figures-collectibles.jpg', '/images/hero-multi-category.jpg'],
    badge: 'Bestseller',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 46,
  },
  {
    name: 'Moonlit Shrine Collector Figurine',
    slug: 'moonlit-shrine-collector-figurine',
    sku: 'SN-ANF-02',
    categorySlug: 'anime-figures-collectibles',
    price: 1299,
    compare_at_price: 1599,
    stock: 12,
    low_stock_threshold: 4,
    short_description: 'Detailed pastel shrine guardian collectible boxed in collector window sleeve.',
    description:
      'A limited-edition stylized figure crafted in muted ivory, blush, and champagne tones. Arrives in an unsealed protective sleeve ready to display or tuck inside a large deluxe gift hamper.',
    materials: 'Matte collector resin-PVC composite',
    dimensions: '15 cm height · 9 cm base',
    care_instructions: 'Handle by the solid base when moving.',
    variants: [{ name: 'Ivory Moonlight', colorHex: '#F5EFE6', skuSuffix: 'IM' }],
    images: ['/images/anime-figures-collectibles.jpg', '/images/gift-hamper-studio.jpg'],
    badge: 'New Arrival',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 24,
  },
  {
    name: 'Mini Desk Buddy Figurine',
    slug: 'mini-desk-buddy-figurine',
    sku: 'SN-ANF-03',
    categorySlug: 'anime-figures-collectibles',
    price: 799,
    compare_at_price: 949,
    stock: 21,
    low_stock_threshold: 5,
    short_description: 'Pocket-sized kawaii desktop figure sized cleanly for custom hampers.',
    description:
      'Lightweight everyday collector charm that perches neatly beside monitors, journals, or bedside lamps without crowding small desks.',
    materials: 'Smooth matte PVC',
    dimensions: '9 cm height',
    care_instructions: 'Wipe with a clean microfibre cloth.',
    variants: [{ name: 'Pastel Blush', colorHex: '#F6DDE5', skuSuffix: 'PB' }],
    images: ['/images/hero-multi-category.jpg', '/images/anime-figures-collectibles.jpg'],
    badge: 'Gift Ready',
    is_bestseller: 1,
    is_new_arrival: 0,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 35,
  },
  {
    name: 'Sakura Enamel Pin & Charm Set',
    slug: 'sakura-enamel-pin-charm-set',
    sku: 'SN-ANM-01',
    categorySlug: 'anime-character-merchandise',
    price: 449,
    compare_at_price: 599,
    stock: 26,
    low_stock_threshold: 5,
    short_description: 'Set of 3 hard-enamel character & blossom pins plus acrylic bag charm.',
    description:
      'Custom rose-gold outlined hard enamel pins with locking rubber clutches for totes, denim jackets, or canvas backpacks, paired with a matching pastel acrylic charm.',
    materials: 'Zinc alloy · Hard cloisonné enamel · Double-sided acrylic',
    dimensions: 'Pins 32mm · Charm 50mm',
    care_instructions: 'Keep clasps fastened cleanly when pinned to knitwear.',
    variants: [
      { name: 'Sakura Rose Gold', colorHex: '#C99A83', skuSuffix: 'SR' },
      { name: 'Lavender Mist', colorHex: '#E7DDF5', skuSuffix: 'LM' },
    ],
    images: ['/images/anime-character-merch.jpg', '/images/gift-hamper-studio.jpg'],
    badge: 'Bestseller',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 42,
  },
  {
    name: 'Pastel Acrylic Character Standee',
    slug: 'pastel-acrylic-character-standee',
    sku: 'SN-ANM-02',
    categorySlug: 'anime-character-merchandise',
    price: 399,
    compare_at_price: 499,
    stock: 30,
    low_stock_threshold: 6,
    short_description: 'Crystal-clear layered acrylic character desk standee with protective film.',
    description:
      'High-definition UV printed 4mm double-layered acrylic standee featuring soft dreamy illustrations and interlocking floral base.',
    materials: 'Optical-grade cast acrylic',
    dimensions: '14 cm height · 6 cm base',
    care_instructions: 'Peel both thin clear protective films before slotting onto base.',
    variants: [{ name: 'Dreamy Blush', colorHex: '#F6DDE5', skuSuffix: 'DB' }],
    images: ['/images/anime-character-merch.jpg', '/images/anime-figures-collectibles.jpg'],
    badge: 'New Arrival',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 28,
  },
  {
    name: 'Embroidered Character Mini Pouch',
    slug: 'embroidered-character-mini-pouch',
    sku: 'SN-ANM-03',
    categorySlug: 'anime-character-merchandise',
    price: 599,
    compare_at_price: 749,
    stock: 19,
    low_stock_threshold: 5,
    short_description: 'Woven pastel zipper pouch with gold character pull for earbuds & coins.',
    description:
      'Soft canvas-cotton zip pouch featuring fine tonal character embroidery and a padded interior lining built to protect lip balms, coins, cables, and pins.',
    materials: 'Washed cotton canvas · Brushed metal zipper',
    dimensions: '14 × 10 × 4 cm',
    care_instructions: 'Spot clean gently with mild soap and cold water.',
    variants: [{ name: 'Warm Cream & Blush', colorHex: '#FFF9F4', skuSuffix: 'CB' }],
    images: ['/images/anime-character-merch.jpg', '/images/accessories-hair-pouches.jpg'],
    badge: '',
    is_bestseller: 0,
    is_new_arrival: 0,
    is_personalisable: 1,
    is_gift_box_eligible: 1,
    sales_count: 31,
  },
  {
    name: 'Pastel Horizon Framed Art Print',
    slug: 'pastel-horizon-framed-art-print',
    sku: 'SN-DEC-01',
    categorySlug: 'posters-room-decor',
    price: 699,
    compare_at_price: 899,
    stock: 16,
    low_stock_threshold: 4,
    short_description: 'Archival 300gsm textured art poster inspired by tranquil anime scenery.',
    description:
      'Gallery-grade pigment print framed in warm champagne oak with shatter-safe acrylic glazing. Instant warmth for desks, reading nooks, or bedroom walls.',
    materials: '300gsm cotton-rag archival paper · Solid oak frame',
    dimensions: 'A4 frame (21 × 29.7 cm)',
    care_instructions: 'Wipe glazing gently with a dry lint-free cloth.',
    variants: [
      { name: 'Natural Oak Frame', colorHex: '#D8B788', skuSuffix: 'OK' },
      { name: 'Rose Gold Slim Frame', colorHex: '#C99A83', skuSuffix: 'RG' },
    ],
    images: ['/images/posters-room-decor.jpg', '/images/hero-multi-category.jpg'],
    badge: 'Bestseller',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 0,
    sales_count: 33,
  },
  {
    name: 'Botanical Scenic Poster Duo (Unframed)',
    slug: 'botanical-scenic-poster-duo',
    sku: 'SN-DEC-02',
    categorySlug: 'posters-room-decor',
    price: 549,
    compare_at_price: 699,
    stock: 22,
    low_stock_threshold: 5,
    short_description: 'Pair of A4 pastel illustration posters rolled safely in a studio sleeve.',
    description:
      'Two curated pastel art prints sized neatly to pin above study desks, frame later, or roll directly beside custom gift hampers.',
    materials: '320gsm matte fine-art cardstock',
    dimensions: 'Set of 2 · A4 (21 × 29.7 cm)',
    care_instructions: 'Ships flat in rigid backing board.',
    variants: [{ name: 'Sakura & Dusk Set', colorHex: '#E7DDF5', skuSuffix: 'SD' }],
    images: ['/images/posters-room-decor.jpg'],
    badge: 'New Arrival',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 25,
  },
  {
    name: 'Ceramic Trinket & Desk Catchall Tray',
    slug: 'ceramic-trinket-desk-tray',
    sku: 'SN-DEC-03',
    categorySlug: 'posters-room-decor',
    price: 499,
    compare_at_price: 649,
    stock: 15,
    low_stock_threshold: 4,
    short_description: 'Fluted warm cream stoneware dish for rings, pins, keys & figurines.',
    description:
      'Hand-glazed matte ivory ceramic tray sized cleanly for nightstands and desks so everyday rings, claw clips, and miniature figures stay organised.',
    materials: 'High-fired matte glazed ceramic',
    dimensions: '14 cm diameter · 2 cm rim',
    care_instructions: 'Rinse lightly and pat dry.',
    variants: [{ name: 'Warm Cream Glaze', colorHex: '#FFF9F4', skuSuffix: 'WC' }],
    images: ['/images/hero-multi-category.jpg', '/images/posters-room-decor.jpg'],
    badge: 'Gift Ready',
    is_bestseller: 0,
    is_new_arrival: 0,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 29,
  },
  {
    name: 'Pearl Accent Blush Claw Clip',
    slug: 'pearl-accent-blush-claw-clip',
    sku: 'SN-ACC-01',
    categorySlug: 'accessories',
    price: 299,
    compare_at_price: 399,
    stock: 34,
    low_stock_threshold: 6,
    short_description: 'Strong-grip matte blush cellulose acetate claw clip with pearl inlaid detail.',
    description:
      'Snag-free rounded teeth hold medium to thick hair comfortably all day without pulling. Pairs effortlessly with neutral outfits and satin scrunchies.',
    materials: 'Plant cellulose acetate · Faux freshwater pearls',
    dimensions: '10.5 cm length',
    care_instructions: 'Wipe hinge dry after damp hair styling.',
    variants: [
      { name: 'Matte Blush', colorHex: '#F6DDE5', skuSuffix: 'MB' },
      { name: 'Warm Champagne', colorHex: '#D8B788', skuSuffix: 'WC' },
    ],
    images: ['/images/accessories-hair-pouches.jpg', '/images/gift-hamper-studio.jpg'],
    badge: 'Bestseller',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 54,
  },
  {
    name: 'Mulberry Silk Scrunchie Duo',
    slug: 'mulberry-silk-scrunchie-duo',
    sku: 'SN-ACC-02',
    categorySlug: 'accessories',
    price: 249,
    compare_at_price: 349,
    stock: 40,
    low_stock_threshold: 8,
    short_description: 'Set of two crease-free blush & champagne satin-silk hair scrunchies.',
    description:
      'Ultra-soft silk sheen minimizes friction and hair breakage whether worn around a low bun or slipped onto your wrist.',
    materials: '22-momme mulberry silk satin blend',
    dimensions: 'Set of 2 · Medium & Classic volume',
    care_instructions: 'Hand wash cold and air dry flat.',
    variants: [{ name: 'Blush & Champagne', colorHex: '#F6DDE5', skuSuffix: 'BC' }],
    images: ['/images/accessories-hair-pouches.jpg'],
    badge: 'Everyday Edit',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    sales_count: 39,
  },
  {
    name: 'Quilted Lavender Vanity & Bag Pouch',
    slug: 'quilted-lavender-vanity-pouch',
    sku: 'SN-ACC-03',
    categorySlug: 'accessories',
    price: 599,
    compare_at_price: 749,
    stock: 17,
    low_stock_threshold: 4,
    short_description: 'Cushioned cotton-quilted pastel organiser pouch with gold zipper & inner pocket.',
    description:
      'Keeps skincare minis, clips, jewellery cases, and daily essentials organised in backpacks or suitcases.',
    materials: 'Quilted organic cotton · Linen lining',
    dimensions: '20 × 12 × 8 cm',
    care_instructions: 'Gentle machine wash inside laundry bag.',
    variants: [{ name: 'Soft Lavender', colorHex: '#E7DDF5', skuSuffix: 'SL' }],
    images: ['/images/accessories-hair-pouches.jpg', '/images/hamper-selfcare-luxury.jpg'],
    badge: 'New Arrival',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 1,
    is_gift_box_eligible: 1,
    sales_count: 27,
  },
];

const REAL_RING_PRODUCTS: SeedProductSpec[] = [
  {
    name: 'Twin Bead Open Ring Set',
    slug: 'twin-bead-open-ring-set',
    sku: 'SN-RNG-01',
    categorySlug: 'rings',
    price: 100,
    compare_at_price: null,
    stock: 20,
    low_stock_threshold: 5,
    short_description:
      'Two gold open-cuff rings — one with teardrop beads and one with faceted hexagon beads.',
    description:
      'A sleek pair of gold open-cuff rings styled with minimal teardrop tips on one band and geometric hexagon tips on the other. Light on the finger and crafted for stacking or solo everyday wear.',
    materials: 'Gold-tone finish',
    dimensions: 'Adjustable size',
    care_instructions: 'Comes in a gift pouch. Store dry and avoid direct perfume sprays.',
    variants: [{ name: 'Gold-Tone Finish', colorHex: '#D4AF37', skuSuffix: 'GF' }],
    images: ['/images/sn-ring-01.jpg'],
    badge: 'New Arrival',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    is_demo_inventory: 0,
    sales_count: 0,
  },
  {
    name: 'Butterfly Cutout Adjustable Ring',
    slug: 'butterfly-cutout-adjustable-ring',
    sku: 'SN-RNG-02',
    categorySlug: 'rings',
    price: 100,
    compare_at_price: null,
    stock: 20,
    low_stock_threshold: 5,
    short_description:
      'Gold geometric butterfly cutout ring with an open adjustable band for effortless daily comfort.',
    description:
      'Fine geometric wing cutouts catch warm daylight in this delicate butterfly statement band. Easy to size gently to any finger for everyday styling or gifting.',
    materials: 'Gold-tone finish',
    dimensions: 'Adjustable size',
    care_instructions: 'Comes in a gift pouch. Wipe softly with a dry cloth after wear.',
    variants: [{ name: 'Gold-Tone Finish', colorHex: '#D4AF37', skuSuffix: 'GF' }],
    images: ['/images/sn-ring-02.jpg'],
    badge: 'New Arrival',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    is_demo_inventory: 0,
    sales_count: 0,
  },
  {
    name: 'Red Tulip Crystal Ring',
    slug: 'red-tulip-crystal-ring',
    sku: 'SN-RNG-03',
    categorySlug: 'rings',
    price: 100,
    compare_at_price: null,
    stock: 20,
    low_stock_threshold: 5,
    short_description:
      'Gold adjustable wrap ring featuring a ruby-red teardrop tulip stone and emerald green leaf accents.',
    description:
      'Inspired by blossoming spring tulips, this dainty wrap-around gold band holds a faceted crimson crystal bordered by twin green crystal leaves.',
    materials: 'Gold-tone finish',
    dimensions: 'Adjustable size',
    care_instructions: 'Comes in a gift pouch. Keep dry and store tucked inside your pouch.',
    variants: [{ name: 'Gold-Tone Finish', colorHex: '#D4AF37', skuSuffix: 'GF' }],
    images: ['/images/sn-ring-03.jpg'],
    badge: 'New Arrival',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    is_demo_inventory: 0,
    sales_count: 0,
  },
  {
    name: 'White Tulip Crystal Ring',
    slug: 'white-tulip-crystal-ring',
    sku: 'SN-RNG-04',
    categorySlug: 'rings',
    price: 100,
    compare_at_price: null,
    stock: 20,
    low_stock_threshold: 5,
    short_description:
      'Gold adjustable band crowned with a clear teardrop crystal tulip and shimmering green leaf stones.',
    description:
      'Crisp faceted clear crystal paired with delicate green leaf accents atop a slender open adjustable band — minimal, luminous, and ready to gift.',
    materials: 'Gold-tone finish',
    dimensions: 'Adjustable size',
    care_instructions: 'Comes in a gift pouch. Avoid water and perfume contact.',
    variants: [{ name: 'Gold-Tone Finish', colorHex: '#D4AF37', skuSuffix: 'GF' }],
    images: ['/images/sn-ring-04.jpg'],
    badge: 'New Arrival',
    is_bestseller: 0,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    is_demo_inventory: 0,
    sales_count: 0,
  },
  {
    name: 'Double Heart Open Ring',
    slug: 'double-heart-open-ring',
    sku: 'SN-RNG-06',
    categorySlug: 'rings',
    price: 100,
    compare_at_price: null,
    stock: 20,
    low_stock_threshold: 5,
    short_description:
      'Gold open-cuff adjustable ring finished with twin polished heart motifs facing one another.',
    description:
      'Minimalist mirror-finish double hearts meet cleanly along an open adjustable band, making this an effortless romantic everyday accent or hamper filler.',
    materials: 'Gold-tone finish',
    dimensions: 'Adjustable size',
    care_instructions: 'Comes in a gift pouch. Polish lightly with a soft lint-free cloth.',
    variants: [{ name: 'Gold-Tone Finish', colorHex: '#D4AF37', skuSuffix: 'GF' }],
    images: ['/images/sn-ring-06.jpg'],
    badge: 'New Arrival',
    is_bestseller: 1,
    is_new_arrival: 1,
    is_personalisable: 0,
    is_gift_box_eligible: 1,
    is_demo_inventory: 0,
    sales_count: 0,
  },
];

const CURATED_ANIME_HAMPER: SeedProductSpec = {
  name: 'Anime & Aesthetic Curation Hamper',
  slug: 'anime-aesthetic-curation-hamper',
  sku: 'SN-HMP-04',
  categorySlug: 'gift-hampers',
  price: 1599,
  compare_at_price: 1949,
  stock: 10,
  low_stock_threshold: 3,
  short_description: 'Ready-to-gift hamper combining collectible figurine, enamel pin set, silk scrunchie & greeting card.',
  description:
    'Built for anime lovers and thoughtful gift-givers alike: includes our Sakura Spirit Chibi Figure, Sakura Enamel Pin Set, Blush Silk Scrunchie, mini soy candle, and your personalised greeting card.',
  materials: 'Rigid hamper box · Matte figurine · Cloisonné enamel pins · Mulberry silk',
  dimensions: '26 × 22 × 11 cm presentation hamper',
  care_instructions: 'Add a complimentary handwritten or printed greeting card message before checkout.',
  variants: [{ name: 'Blush & Lavender Ribbon', colorHex: '#E7DDF5', skuSuffix: 'BL' }],
  images: ['/images/gift-hamper-studio.jpg', '/images/anime-figures-collectibles.jpg'],
  badge: 'Gift Ready',
  is_bestseller: 1,
  is_new_arrival: 1,
  is_personalisable: 1,
  is_gift_box_eligible: 0,
  sales_count: 32,
};

function runIdempotentRefinementMigration(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // Ensure customer accounts & idempotency/delivery_instructions columns exist without touching historical orders
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_customer_accounts_email ON customer_accounts(email);
  `);

  const orderCols = (db.prepare('PRAGMA table_info(orders)').all() as { name: string }[]).map((c) => c.name);
  if (!orderCols.includes('delivery_instructions')) {
    db.exec("ALTER TABLE orders ADD COLUMN delivery_instructions TEXT NOT NULL DEFAULT ''");
  }
  if (!orderCols.includes('idempotency_key')) {
    db.exec('ALTER TABLE orders ADD COLUMN idempotency_key TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key ON orders(idempotency_key)');

  // Ensure strictly the 7 approved categories exist and consolidate all products into them cleanly
  const upsertCat = db.prepare(`
    INSERT INTO categories (name, slug, description, image, starting_price, sort_order, is_visible, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      image = excluded.image,
      starting_price = excluded.starting_price,
      sort_order = excluded.sort_order,
      is_visible = 1
  `);

  const catIdsBySlug: Record<string, number> = {};
  for (const cat of TARGET_CATEGORIES) {
    upsertCat.run(cat.name, cat.slug, cat.description, cat.image, cat.starting_price, cat.sort_order, now);
    const row = db.prepare('SELECT id FROM categories WHERE slug = ?').get(cat.slug) as { id: number };
    catIdsBySlug[cat.slug] = row.id;
  }

  // Map existing products cleanly into the 7 approved categories
  if (catIdsBySlug['rings']) {
    db.prepare("UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-RNG-%'").run(
      catIdsBySlug['rings'],
      now
    );
  }
  if (catIdsBySlug['earrings']) {
    db.prepare("UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-EAR-%'").run(
      catIdsBySlug['earrings'],
      now
    );
  }
  if (catIdsBySlug['bracelets']) {
    db.prepare("UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-BRC-%'").run(
      catIdsBySlug['bracelets'],
      now
    );
  }
  if (catIdsBySlug['anime']) {
    db.prepare(
      "UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-ANF-%' OR sku LIKE 'SN-ANM-%'"
    ).run(catIdsBySlug['anime'], now);
    // Deactivate Posters & Room Decor items and move out of deleted category
    db.prepare(
      "UPDATE products SET category_id = ?, is_active = 0, updated_at = ? WHERE sku LIKE 'SN-DEC-%'"
    ).run(catIdsBySlug['anime'], now);
  }
  if (catIdsBySlug['newly-launched']) {
    db.prepare("UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-ACC-%'").run(
      catIdsBySlug['newly-launched'],
      now
    );
  }
  if (catIdsBySlug['personalised-gifts']) {
    db.prepare(
      "UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-NCK-%' OR sku LIKE 'SN-PRS-%'"
    ).run(catIdsBySlug['personalised-gifts'], now);
  }
  if (catIdsBySlug['gift-hampers']) {
    db.prepare("UPDATE products SET category_id = ?, updated_at = ? WHERE sku LIKE 'SN-HMP-%'").run(
      catIdsBySlug['gift-hampers'],
      now
    );
  }

  // Remove legacy posters-room-decor category only if no products reference it
  db.prepare(
    `DELETE FROM categories WHERE slug = 'posters-room-decor' AND id NOT IN (SELECT DISTINCT category_id FROM products)`
  ).run();

  // Sync real ₹100 ring products and remove old demo ring images cleanly
  const jewelleryCatRow = { id: catIdsBySlug['rings'] };
  if (jewelleryCatRow.id) {
    // Clean stale Charm Bracelet demo image reference
    db.prepare(
      "UPDATE products SET images_json = '[\"/images/bracelets-rose-gold.jpg\"]', updated_at = ? WHERE sku = 'SN-BRC-02' AND images_json LIKE '%rings-delicate-stack%'"
    ).run(now);

    const updateExistingRingStmt = db.prepare(`
      UPDATE products SET
        name = ?, slug = ?, sku = ?, category_id = ?, price = ?, compare_at_price = NULL,
        stock = ?, low_stock_threshold = ?, short_description = ?, description = ?,
        materials = ?, dimensions = ?, care_instructions = ?, variants_json = ?,
        images_json = ?, badge = ?, is_bestseller = ?, is_new_arrival = ?,
        is_personalisable = ?, is_gift_box_eligible = ?, is_demo_inventory = ?, is_active = 1,
        sales_count = 0, created_at = ?, updated_at = ?
      WHERE id = ?
    `);

    const insertRealRingStmt = db.prepare(`
      INSERT INTO products (
        name, slug, sku, category_id, price, compare_at_price, stock, low_stock_threshold,
        short_description, description, materials, dimensions, care_instructions,
        variants_json, images_json, badge, is_bestseller, is_new_arrival,
        is_personalisable, is_gift_box_eligible, is_demo_inventory, is_active, sales_count,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
    `);

    for (const r of REAL_RING_PRODUCTS) {
      const match = db
        .prepare('SELECT id FROM products WHERE sku = ? OR slug = ? OR LOWER(name) = LOWER(?) LIMIT 1')
        .get(r.sku, r.slug, r.name) as { id: number } | undefined;
      if (match) {
        updateExistingRingStmt.run(
          r.name,
          r.slug,
          r.sku,
          jewelleryCatRow.id,
          r.price,
          r.stock,
          r.low_stock_threshold,
          r.short_description,
          r.description,
          r.materials,
          r.dimensions,
          r.care_instructions,
          JSON.stringify(r.variants),
          JSON.stringify(r.images),
          r.badge,
          r.is_bestseller,
          r.is_new_arrival,
          r.is_personalisable,
          r.is_gift_box_eligible,
          r.is_demo_inventory ?? 0,
          now,
          now,
          match.id
        );
      } else {
        insertRealRingStmt.run(
          r.name,
          r.slug,
          r.sku,
          jewelleryCatRow.id,
          r.price,
          r.stock,
          r.low_stock_threshold,
          r.short_description,
          r.description,
          r.materials,
          r.dimensions,
          r.care_instructions,
          JSON.stringify(r.variants),
          JSON.stringify(r.images),
          r.badge,
          r.is_bestseller,
          r.is_new_arrival,
          r.is_personalisable,
          r.is_gift_box_eligible,
          r.is_demo_inventory ?? 0,
          now,
          now
        );
      }
    }

    // Remove deprecated demo rings if any remain
    db.prepare(
      "DELETE FROM products WHERE slug IN ('delicate-stacking-ring-set', 'blush-rose-quartz-solitaire-ring')"
    ).run();

    // Update historical demo order item image references away from deleted demo ring jpg
    db.prepare(
      "UPDATE order_items SET name = 'Twin Bead Open Ring Set', image = '/images/sn-ring-01.jpg' WHERE image LIKE '%rings-delicate-stack%' OR name IN ('Delicate Stacking Ring Set', 'Blush Rose Quartz Solitaire Ring')"
    ).run();
  }

  // Insert missing new-category & multi-category hamper demo items without removing/overwriting existing products
  const checkSku = db.prepare('SELECT id FROM products WHERE sku = ? OR slug = ?');
  const getCatId = db.prepare('SELECT id FROM categories WHERE slug = ?');
  const insertMissingProd = db.prepare(`
    INSERT INTO products (
      name, slug, sku, category_id, price, compare_at_price, stock, low_stock_threshold,
      short_description, description, materials, dimensions, care_instructions,
      variants_json, images_json, badge, is_bestseller, is_new_arrival,
      is_personalisable, is_gift_box_eligible, is_demo_inventory, is_active, sales_count,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?)
  `);

  for (const p of [...MULTI_CATEGORY_PRODUCTS.filter((x) => !x.sku.startsWith('SN-DEC-')), CURATED_ANIME_HAMPER]) {
    const existing = checkSku.get(p.sku, p.slug) as { id: number } | undefined;
    if (!existing) {
      const mappedSlug =
        p.sku.startsWith('SN-ANF-') || p.sku.startsWith('SN-ANM-')
          ? 'anime'
          : p.sku.startsWith('SN-ACC-')
            ? 'newly-launched'
            : p.categorySlug;
      const cat = getCatId.get(mappedSlug) as { id: number } | undefined;
      if (cat) {
        insertMissingProd.run(
          p.name,
          p.slug,
          p.sku,
          cat.id,
          p.price,
          p.compare_at_price,
          p.stock,
          p.low_stock_threshold,
          p.short_description,
          p.description,
          p.materials,
          p.dimensions,
          p.care_instructions,
          JSON.stringify(p.variants),
          JSON.stringify(p.images),
          p.badge,
          p.is_bestseller,
          p.is_new_arrival,
          p.is_personalisable,
          p.is_gift_box_eligible,
          p.sales_count,
          now,
          now
        );
      }
    }
  }

  // Non-destructive copy refinements on existing rows
  db.prepare(
    "UPDATE products SET name = 'Personalised Keepsake Hamper', updated_at = ? WHERE slug = 'personalised-gift-box' AND name = 'Personalised Gift Box'"
  ).run(now);

  db.prepare(
    "UPDATE gift_box_options SET name = 'Petite Ivory Keepsake Hamper', subtitle = 'Compact style · Fits 2–3 goodies + card', image = '/images/gift-hamper-studio.jpg' WHERE option_type = 'box' AND name = 'Ivory Keepsake Box'"
  ).run();
  db.prepare(
    "UPDATE gift_box_options SET name = 'Blush Ribbon Signature Hamper', subtitle = 'Medium style · Fits 3–5 multi-category items' WHERE option_type = 'box' AND name = 'Blush Ribbon Box'"
  ).run();
  db.prepare(
    "UPDATE gift_box_options SET name = 'Lavender Velvet Deluxe Hamper', subtitle = 'Large presentation style · Ideal for figures & keepsakes' WHERE option_type = 'box' AND name = 'Lavender Velvet Box'"
  ).run();

  // Remove stale COD payment markers on existing rows honestly
  db.prepare(
    "UPDATE orders SET payment_method = 'pending_payment' WHERE LOWER(payment_method) = 'cod'"
  ).run();
  db.prepare(
    "UPDATE orders SET payment_status = 'unpaid' WHERE LOWER(payment_status) = 'cod_pending'"
  ).run();
  db.prepare(
    "UPDATE order_status_history SET note = 'Order placed online (pending payment)' WHERE note = 'COD order placed online'"
  ).run();
  db.prepare(
    "UPDATE order_status_history SET note = 'Delivered by courier partner' WHERE note = 'Delivered & COD collected'"
  ).run();

  // Upgrade unedited legacy site_content & store_settings rows
  const siteRow = db.prepare("SELECT value_json FROM site_content WHERE key = 'site_content'").get() as
    | { value_json: string }
    | undefined;
  if (siteRow) {
    try {
      const parsed = JSON.parse(siteRow.value_json) as Partial<SiteContent>;
      if (
        !parsed.hero ||
        parsed.hero.headline === 'Little Things. Beautiful Memories.' ||
        parsed.hero.secondaryCtaHref === '/build-gift-box' ||
        parsed.giftBoxBand?.headline === 'Build Your Own Gift Box' ||
        JSON.stringify(parsed).includes('posters-room-decor') ||
        JSON.stringify(parsed).includes('anime-figures-collectibles')
      ) {
        db.prepare(
          "UPDATE site_content SET value_json = ?, updated_at = ? WHERE key = 'site_content'"
        ).run(JSON.stringify(DEFAULT_SITE_CONTENT), now);
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const settingsRow = db
    .prepare("SELECT value_json FROM site_content WHERE key = 'store_settings'")
    .get() as { value_json: string } | undefined;
  if (settingsRow) {
    try {
      const parsed = JSON.parse(settingsRow.value_json) as Record<string, unknown>;
      let changed = false;
      if ('codEnabled' in parsed) {
        delete parsed.codEnabled;
        changed = true;
      }
      if ('codMaxAmount' in parsed) {
        delete parsed.codMaxAmount;
        changed = true;
      }
      if (parsed.tagline === 'Little Things. Beautiful Memories.') {
        parsed.tagline = DEFAULT_STORE_SETTINGS.tagline;
        changed = true;
      }
      if (
        parsed.whatsappWelcomeMessage ===
        'Hello SN STORE! I would love to explore your jewellery and gifting collection.'
      ) {
        parsed.whatsappWelcomeMessage = DEFAULT_STORE_SETTINGS.whatsappWelcomeMessage;
        changed = true;
      }
      if (parsed.razorpayEnabled === true) {
        parsed.razorpayEnabled = false;
        changed = true;
      }
      if (changed) {
        db.prepare(
          "UPDATE site_content SET value_json = ?, updated_at = ? WHERE key = 'store_settings'"
        ).run(JSON.stringify(parsed), now);
      }
    } catch {
      // ignore malformed JSON
    }
  }
}

export function seedIfEmpty(db: DatabaseSync): void {
  const existingCat = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number };
  if (existingCat.cnt > 0) {
    runIdempotentRefinementMigration(db);
    ensureCatalogueHierarchyAndSampleProducts(db);
    return;
  }

  const now = new Date();
  const daysAgoIso = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

  // Ensure customer accounts schema exists on fresh DB
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_customer_accounts_email ON customer_accounts(email);
  `);

  // 1. Seed Categories (7 main categories)
  const insertCat = db.prepare(`
    INSERT INTO categories (name, slug, description, image, starting_price, sort_order, is_visible, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const catIdBySlug: Record<string, number> = {};
  for (const cat of TARGET_CATEGORIES) {
    const info = insertCat.run(
      cat.name,
      cat.slug,
      cat.description,
      cat.image,
      cat.starting_price,
      cat.sort_order,
      daysAgoIso(30)
    );
    catIdBySlug[cat.slug] = Number(info.lastInsertRowid);
  }

  // 2. Seed Products (Jewellery + Anime Collectibles + Merch + Room Decor + Accessories + Hampers)
  const products: SeedProductSpec[] = [
    {
      name: 'Minimal Gold Pendant Necklace',
      slug: 'minimal-gold-pendant-necklace',
      sku: 'SN-NCK-01',
      categorySlug: 'rings',
      price: 499,
      compare_at_price: 649,
      stock: 24,
      low_stock_threshold: 5,
      short_description: 'Fine 18k gold-tone daily pendant on an anti-tarnish 18-inch chain.',
      description:
        'An effortless daily pendant crafted on a fine 18-inch chain. Lightweight, skin-friendly, and finished in warm 18k gold tone for layering or wearing solo.',
      materials: 'Anti-tarnish 316L stainless steel base, 18k gold PVD finish',
      dimensions: '18 inches + 2-inch extender · Pendant 8mm',
      care_instructions:
        'Avoid direct contact with perfumes and store in the provided velvet pouch after wear.',
      variants: [
        { name: 'Warm Gold', colorHex: '#D4AF37', skuSuffix: 'WG' },
        { name: 'Rose Gold', colorHex: '#C99A83', skuSuffix: 'RG' },
      ],
      images: [
        '/images/necklaces-minimal-gold.jpg',
        '/images/necklaces-pearl-drop.jpg',
        '/images/hero-editorial.jpg',
      ],
      badge: 'Bestseller',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 1,
      is_gift_box_eligible: 1,
      sales_count: 64,
    },
    {
      name: 'Heart Layered Necklace',
      slug: 'heart-layered-necklace',
      sku: 'SN-NCK-02',
      categorySlug: 'rings',
      price: 699,
      compare_at_price: 899,
      stock: 3,
      low_stock_threshold: 5,
      short_description: 'Two-tier sculpted chain featuring a delicate heart charm.',
      description:
        'Designed for instant effortless layering without tangling. Pairs a fine bead choker chain with a warm sculpted heart medallion.',
      materials: 'Hypoallergenic brass with 18k champagne gold micron plating',
      dimensions: '15 inch inner strand · 17 inch outer strand',
      care_instructions: 'Wipe gently with the included soft microfibre cloth after each wear.',
      variants: [
        { name: 'Champagne Gold', colorHex: '#D8B788', skuSuffix: 'CG' },
        { name: 'Rose Gold', colorHex: '#C99A83', skuSuffix: 'RG' },
      ],
      images: ['/images/necklaces-heart-layered.jpg', '/images/necklaces-minimal-gold.jpg'],
      badge: 'Bestseller',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 0,
      is_gift_box_eligible: 1,
      sales_count: 42,
    },
    {
      name: 'Pearl Drop Necklace',
      slug: 'pearl-drop-necklace',
      sku: 'SN-NCK-03',
      categorySlug: 'rings',
      price: 599,
      compare_at_price: 749,
      stock: 18,
      low_stock_threshold: 5,
      short_description: 'Luminous freshwater baroque pearl suspended on a slender gold chain.',
      description:
        'Each natural freshwater pearl carries subtle organic lustre, gracefully paired with a whisper-thin chain suited for festive kurtas and crisp collars alike.',
      materials: 'Natural freshwater pearl · Anti-tarnish stainless steel chain',
      dimensions: '16 inches + 2-inch extender · 10mm pearl drop',
      care_instructions: 'Keep away from moisture and sprays; store flat inside the velvet pouch.',
      variants: [{ name: 'Ivory Pearl & Gold', colorHex: '#F5EFE6', skuSuffix: 'IP' }],
      images: ['/images/necklaces-pearl-drop.jpg', '/images/necklaces-minimal-gold.jpg'],
      badge: 'Everyday Edit',
      is_bestseller: 1,
      is_new_arrival: 1,
      is_personalisable: 0,
      is_gift_box_eligible: 1,
      sales_count: 37,
    },
    {
      name: 'Golden Hoop Earrings',
      slug: 'golden-hoop-earrings',
      sku: 'SN-EAR-01',
      categorySlug: 'rings',
      price: 299,
      compare_at_price: 399,
      stock: 32,
      low_stock_threshold: 6,
      short_description: 'Featherlight sculpted 18k gold-tone huggie hoops for all-day comfort.',
      description:
        'Hollow-core lightweight hoops engineered so you barely feel them on your ears. Click-clasp closure sits securely from morning errands to evening dinners.',
      materials: 'Stainless steel with tarnish-resistant 18k gold plating',
      dimensions: '18mm outer diameter · 2.4g per earring',
      care_instructions: 'Clean posts periodically with a dry cotton swab.',
      variants: [
        { name: 'Classic Gold', colorHex: '#D4AF37', skuSuffix: 'CG' },
        { name: 'Rose Gold', colorHex: '#C99A83', skuSuffix: 'RG' },
      ],
      images: ['/images/earrings-golden-hoops.jpg', '/images/hero-editorial.jpg'],
      badge: 'Bestseller',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 0,
      is_gift_box_eligible: 1,
      sales_count: 58,
    },
    {
      name: 'Pearl Stud Earrings',
      slug: 'pearl-stud-earrings',
      sku: 'SN-EAR-02',
      categorySlug: 'rings',
      price: 249,
      compare_at_price: 349,
      stock: 28,
      low_stock_threshold: 6,
      short_description: 'Timeless 7mm freshwater pearl studs with comfortable butterfly backs.',
      description:
        'Quietly refined everyday pearl studs matched by hand for balanced lustre and symmetry. Delivered in a ribboned mini studio box.',
      materials: 'Freshwater pearls · Sterling-toned hypoallergenic posts',
      dimensions: '7mm diameter',
      care_instructions: 'Put on after applying skincare or fragrance.',
      variants: [{ name: 'Warm Ivory Pearl', colorHex: '#F9F3EC', skuSuffix: 'WP' }],
      images: ['/images/earrings-golden-hoops.jpg', '/images/necklaces-pearl-drop.jpg'],
      badge: 'Everyday Edit',
      is_bestseller: 0,
      is_new_arrival: 0,
      is_personalisable: 0,
      is_gift_box_eligible: 1,
      sales_count: 45,
    },
    {
      name: 'Korean Flower Earrings',
      slug: 'korean-flower-earrings',
      sku: 'SN-EAR-03',
      categorySlug: 'rings',
      price: 349,
      compare_at_price: 449,
      stock: 4,
      low_stock_threshold: 6,
      short_description: 'Pastel pearl and gold floral drops inspired by botanical blooms.',
      description:
        'Delicate matte blush-ivory petals framing a micro pearl centre. Soft movement catches warm natural light without feeling heavy.',
      materials: 'Enamel alloy petals · Faux pearl core · Hypoallergenic S925 pin',
      dimensions: '24mm drop length',
      care_instructions: 'Store individually in your SN STORE pouch to protect enamel petals.',
      variants: [
        { name: 'Blush Petal', colorHex: '#F6DDE5', skuSuffix: 'BP' },
        { name: 'Soft Lavender', colorHex: '#E7DDF5', skuSuffix: 'SL' },
      ],
      images: ['/images/earrings-korean-flower.jpg', '/images/earrings-golden-hoops.jpg'],
      badge: 'New Arrival',
      is_bestseller: 0,
      is_new_arrival: 1,
      is_personalisable: 0,
      is_gift_box_eligible: 1,
      sales_count: 31,
    },
    {
      name: 'Rose Gold Bracelet',
      slug: 'rose-gold-bracelet',
      sku: 'SN-BRC-01',
      categorySlug: 'rings',
      price: 399,
      compare_at_price: 499,
      stock: 22,
      low_stock_threshold: 5,
      short_description: 'Slim rose gold slider chain bracelet with subtle crystal glint.',
      description:
        'Warm rose-gold plated bracelet designed with an adjustable slider bead so it fits every wrist effortlessly—ideal for gifting without guessing size.',
      materials: '316L Stainless steel · Rose gold IP finish · Cubic zirconia accents',
      dimensions: 'Adjustable 6 to 8.5 inches',
      care_instructions: 'Water-resistant for daily handwashing; pat dry softly.',
      variants: [{ name: 'Rose Gold', colorHex: '#C99A83', skuSuffix: 'RG' }],
      images: ['/images/bracelets-rose-gold.jpg', '/images/hero-editorial.jpg'],
      badge: 'Bestseller',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 1,
      is_gift_box_eligible: 1,
      sales_count: 51,
    },
    {
      name: 'Charm Bracelet',
      slug: 'charm-bracelet',
      sku: 'SN-BRC-02',
      categorySlug: 'rings',
      price: 449,
      compare_at_price: 599,
      stock: 15,
      low_stock_threshold: 5,
      short_description: 'Dainty paperclip link bracelet adorned with moon & heart charms.',
      description:
        'Playful yet poised link bracelet featuring tiny sculpted star, crescent, and heart talismans. Includes an optional custom initial tag.',
      materials: '18k gold-plated stainless steel',
      dimensions: '7 inches + 1.5-inch extender',
      care_instructions: 'Clasp securely and store flat when travelling.',
      variants: [
        { name: 'Warm Gold', colorHex: '#D4AF37', skuSuffix: 'WG' },
        { name: 'Rose Gold', colorHex: '#C99A83', skuSuffix: 'RG' },
      ],
      images: ['/images/bracelets-rose-gold.jpg'],
      badge: 'New Arrival',
      is_bestseller: 0,
      is_new_arrival: 1,
      is_personalisable: 1,
      is_gift_box_eligible: 1,
      sales_count: 27,
    },
    {
      name: 'Pearl Beaded Bracelet',
      slug: 'pearl-beaded-bracelet',
      sku: 'SN-BRC-03',
      categorySlug: 'rings',
      price: 299,
      compare_at_price: 399,
      stock: 19,
      low_stock_threshold: 5,
      short_description: 'Seed-pearl wrist strand finished with a golden lobster clasp.',
      description:
        'Petite ivory pearls strung on flexible coated steel wire with gold spacer beads for an airy coastal touch.',
      materials: 'Seed pearls · Gold-tone brass spacers',
      dimensions: '6.8 inches + 1-inch extender',
      care_instructions: 'Wipe gently after humid outdoor wear.',
      variants: [{ name: 'Ivory & Gold', colorHex: '#F3ECE2', skuSuffix: 'IG' }],
      images: ['/images/bracelets-rose-gold.jpg', '/images/necklaces-pearl-drop.jpg'],
      badge: '',
      is_bestseller: 0,
      is_new_arrival: 0,
      is_personalisable: 0,
      is_gift_box_eligible: 1,
      sales_count: 23,
    },
    ...REAL_RING_PRODUCTS,
    {
      name: 'Mini Birthday Hamper',
      slug: 'mini-birthday-hamper',
      sku: 'SN-HMP-01',
      categorySlug: 'gift-hampers',
      price: 799,
      compare_at_price: 999,
      stock: 16,
      low_stock_threshold: 5,
      short_description: 'Blush ribbon box with pearl studs, rose gold bracelet, wax sachet & card.',
      description:
        'A joyful ready-to-gift keepsake box curated for birthdays. Includes Pearl Stud Earrings, Rose Gold Bracelet, hand-poured floral wax sachet, and your personalised note.',
      materials: 'Rigid keepsake box · Anti-tarnish jewellery · Botanical soy wax sachet',
      dimensions: '22 × 18 × 8 cm rigid box',
      care_instructions: 'Includes individual care pouches for each jewellery piece.',
      variants: [
        { name: 'Blush Pink Box', colorHex: '#F6DDE5', skuSuffix: 'BP' },
        { name: 'Soft Lavender Box', colorHex: '#E7DDF5', skuSuffix: 'SL' },
      ],
      images: ['/images/hamper-birthday-blush.jpg', '/images/gift-hamper-studio.jpg'],
      badge: 'Gift Ready',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 1,
      is_gift_box_eligible: 0,
      sales_count: 47,
    },
    {
      name: 'Luxury Self-Care Hamper',
      slug: 'luxury-self-care-hamper',
      sku: 'SN-HMP-02',
      categorySlug: 'gift-hampers',
      price: 1299,
      compare_at_price: 1599,
      stock: 14,
      low_stock_threshold: 4,
      short_description: 'Lavender & ivory hamper with ceramic soy candle, pendant, fairy lights & ribbon.',
      description:
        'Designed for unhurried evenings and milestone gifting. Combines a hand-poured vanilla-lavender soy candle, Minimal Gold Pendant Necklace, warm fairy lights, and calligraphy message card.',
      materials: 'Velvet-lined keepsake box · Soy wax candle · 18k gold-tone pendant',
      dimensions: '26 × 22 × 10 cm box',
      care_instructions: 'Trim candle wick to 5mm before each lighting.',
      variants: [
        { name: 'Lavender Velvet', colorHex: '#E7DDF5', skuSuffix: 'LV' },
        { name: 'Warm Ivory', colorHex: '#FFF9F4', skuSuffix: 'WI' },
      ],
      images: ['/images/hamper-selfcare-luxury.jpg', '/images/gift-hamper-studio.jpg'],
      badge: 'Gift Ready',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 1,
      is_gift_box_eligible: 0,
      sales_count: 53,
    },
    {
      name: 'Anniversary Special Hamper',
      slug: 'anniversary-special-hamper',
      sku: 'SN-HMP-03',
      categorySlug: 'gift-hampers',
      price: 1799,
      compare_at_price: 2199,
      stock: 4,
      low_stock_threshold: 5,
      short_description: 'Signature rose-gold jewellery pairing, scented candle, dried blooms & keepsake box.',
      description:
        'Our most cherished romantic hamper. Features the Heart Layered Necklace, Rose Gold Bracelet, ceramic soy candle, preserved blooms, fairy lights, and a wax-sealed letter.',
      materials: 'Heirloom rigid box · Anti-tarnish rose gold pieces · Soy candle',
      dimensions: '28 × 24 × 11 cm presentation box',
      care_instructions: 'Keep dried botanicals away from direct humidity.',
      variants: [{ name: 'Blush & Rose Gold', colorHex: '#C99A83', skuSuffix: 'BR' }],
      images: ['/images/hamper-selfcare-luxury.jpg', '/images/hamper-birthday-blush.jpg'],
      badge: 'Signature',
      is_bestseller: 1,
      is_new_arrival: 0,
      is_personalisable: 1,
      is_gift_box_eligible: 0,
      sales_count: 38,
    },
    {
      name: 'Personalised Keepsake Hamper',
      slug: 'personalised-gift-box',
      sku: 'SN-PRS-01',
      categorySlug: 'personalised-gifts',
      price: 1499,
      compare_at_price: 1799,
      stock: 11,
      low_stock_threshold: 4,
      short_description: 'Custom engraved keepsake locket, velvet pouch & wax-sealed cotton greeting card.',
      description:
        'Personalised with initials or a meaningful date inside the keepsake locket and printed/handwritten on heavyweight ivory cotton stationery sealed in lavender wax.',
      materials: 'Rose-gold stainless steel locket · Cotton deckle-edge stationery · Rigid box',
      dimensions: '24 × 20 × 9 cm box · Locket 18mm',
      care_instructions: 'Add your engraving initials and personal message before adding to bag.',
      variants: [
        { name: 'Rose Gold Locket', colorHex: '#C99A83', skuSuffix: 'RG' },
        { name: 'Warm Gold Locket', colorHex: '#D4AF37', skuSuffix: 'WG' },
      ],
      images: ['/images/hamper-personalised-box.jpg', '/images/atelier-story.jpg'],
      badge: 'Signature',
      is_bestseller: 1,
      is_new_arrival: 1,
      is_personalisable: 1,
      is_gift_box_eligible: 0,
      sales_count: 41,
    },
    {
      name: 'Engraved Keepsake Locket',
      slug: 'engraved-keepsake-locket',
      sku: 'SN-PRS-02',
      categorySlug: 'personalised-gifts',
      price: 899,
      compare_at_price: 1099,
      stock: 14,
      low_stock_threshold: 4,
      short_description: 'Oval heirloom-inspired hinged locket custom-engraved with initials or date.',
      description:
        'A delicate hinged oval locket holding space for a miniature photograph and custom front engraving. Presented in a velvet keepsake box.',
      materials: '18k gold PVD stainless steel · Tarnish-free waterproof coating',
      dimensions: '18 × 14mm locket · 18-inch chain',
      care_instructions: 'Enter 1–3 initials or short date in the personalisation field.',
      variants: [
        { name: 'Warm Gold', colorHex: '#D4AF37', skuSuffix: 'WG' },
        { name: 'Rose Gold', colorHex: '#C99A83', skuSuffix: 'RG' },
      ],
      images: ['/images/hamper-personalised-box.jpg', '/images/necklaces-minimal-gold.jpg'],
      badge: 'New Arrival',
      is_bestseller: 0,
      is_new_arrival: 1,
      is_personalisable: 1,
      is_gift_box_eligible: 1,
      sales_count: 26,
    },
    CURATED_ANIME_HAMPER,
    ...MULTI_CATEGORY_PRODUCTS.filter((x) => !x.sku.startsWith('SN-DEC-')),
  ];

  // Ensure delivery_instructions and idempotency_key exist on fresh DB
  const freshCols = (db.prepare('PRAGMA table_info(orders)').all() as { name: string }[]).map((c) => c.name);
  if (!freshCols.includes('delivery_instructions')) {
    db.exec("ALTER TABLE orders ADD COLUMN delivery_instructions TEXT NOT NULL DEFAULT ''");
  }
  if (!freshCols.includes('idempotency_key')) {
    db.exec('ALTER TABLE orders ADD COLUMN idempotency_key TEXT');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key ON orders(idempotency_key)');

  const resolveFreshCatSlug = (p: SeedProductSpec) => {
    if (p.sku.startsWith('SN-RNG-')) return 'rings';
    if (p.sku.startsWith('SN-EAR-')) return 'earrings';
    if (p.sku.startsWith('SN-BRC-')) return 'bracelets';
    if (p.sku.startsWith('SN-ANF-') || p.sku.startsWith('SN-ANM-')) return 'anime';
    if (p.sku.startsWith('SN-ACC-')) return 'newly-launched';
    if (p.sku.startsWith('SN-NCK-') || p.sku.startsWith('SN-PRS-')) return 'personalised-gifts';
    if (p.sku.startsWith('SN-HMP-')) return 'gift-hampers';
    return p.categorySlug;
  };

  const insertProd = db.prepare(`
    INSERT INTO products (
      name, slug, sku, category_id, price, compare_at_price, stock, low_stock_threshold,
      short_description, description, materials, dimensions, care_instructions,
      variants_json, images_json, badge, is_bestseller, is_new_arrival,
      is_personalisable, is_gift_box_eligible, is_demo_inventory, is_active, sales_count,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);

  const prodIdBySlug: Record<string, number> = {};
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const catId = catIdBySlug[resolveFreshCatSlug(p)] ?? catIdBySlug['newly-launched'];
    const ts = daysAgoIso(Math.max(0, 25 - i));
    const info = insertProd.run(
      p.name,
      p.slug,
      p.sku,
      catId,
      p.price,
      p.compare_at_price,
      p.stock,
      p.low_stock_threshold,
      p.short_description,
      p.description,
      p.materials,
      p.dimensions,
      p.care_instructions,
      JSON.stringify(p.variants),
      JSON.stringify(p.images),
      p.badge,
      p.is_bestseller,
      p.is_new_arrival,
      p.is_personalisable,
      p.is_gift_box_eligible,
      p.is_demo_inventory ?? 1,
      p.sales_count,
      ts,
      ts
    );
    prodIdBySlug[p.slug] = Number(info.lastInsertRowid);
  }

  // 3. Seed Gift Hamper Studio Options
  const insertGiftOpt = db.prepare(`
    INSERT INTO gift_box_options (option_type, name, subtitle, price, image, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);

  const giftOptions = [
    ['box', 'Petite Ivory Keepsake Hamper', 'Compact style · Fits 2–3 goodies + greeting card', 199, '/images/gift-hamper-studio.jpg', 1],
    ['box', 'Blush Ribbon Signature Hamper', 'Medium style · Fits 3–5 multi-category items', 249, '/images/hamper-birthday-blush.jpg', 2],
    ['box', 'Lavender Velvet Deluxe Hamper', 'Large presentation style · Ideal for figures & keepsakes', 299, '/images/hamper-selfcare-luxury.jpg', 3],
    ['extra', 'Warm Fairy Lights', '2m copper-wire micro glow string (battery included)', 99, '/images/gift-hamper-studio.jpg', 1],
    ['extra', 'Mini Soy Candle (Vanilla Rose)', 'Hand-poured 60g ceramic studio candle', 199, '/images/hamper-selfcare-luxury.jpg', 2],
    ['extra', 'Dried Rose & Lavender Bouquet', 'Miniature preserved floral posy', 149, '/images/hamper-birthday-blush.jpg', 3],
    ['extra', 'Brass Keepsake Photo Stand', 'Minimalist table clip for polaroid prints', 179, '/images/atelier-story.jpg', 4],
    ['packaging', 'Blush Silk Ribbon (Complimentary)', 'Hand-tied satin ribbon + studio card', 0, '/images/gift-hamper-studio.jpg', 1],
    ['packaging', 'Soft Lavender Wax Seal', 'Botanical wax seal on deckle-edge card', 49, '/images/hamper-personalised-box.jpg', 2],
    ['packaging', 'Rose Gold Foil Sleeve', 'Custom printed keepsake outer sleeve', 79, '/images/hero-multi-category.jpg', 3],
  ] as const;

  for (const opt of giftOptions) {
    insertGiftOpt.run(...opt);
  }

  // 4. Seed Coupons
  const insertCoupon = db.prepare(`
    INSERT INTO coupons (
      code, description, discount_type, discount_value, min_order_amount,
      max_discount_amount, usage_limit, used_count, expires_at, is_active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertCoupon.run(
    'MEMORIES10',
    'Extra 10% off boutique orders & hampers above ₹699',
    'percent',
    10,
    699,
    500,
    500,
    18,
    null,
    daysAgoIso(20)
  );
  insertCoupon.run(
    'WELCOME150',
    'Flat ₹150 off your first gifting order above ₹1,199',
    'fixed',
    150,
    1199,
    150,
    250,
    9,
    null,
    daysAgoIso(20)
  );
  insertCoupon.run(
    'FESTIVE15',
    '15% celebratory privilege on orders above ₹1,499',
    'percent',
    15,
    1499,
    600,
    200,
    4,
    null,
    daysAgoIso(10)
  );

  // 5. Seed Sample Customers & Orders (for multi-day analytics, tracking & admin demo)
  const insertCustomer = db.prepare(`
    INSERT INTO customers (name, email, phone, city, state, total_orders, total_spent, last_order_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleCustomers = [
    {
      name: 'Ananya Sharma',
      email: 'ananya.sharma@example.in',
      phone: '+91 98201 44510',
      city: 'Mumbai',
      state: 'Maharashtra',
      total_orders: 1,
      total_spent: 1618,
      last_order_at: daysAgoIso(1),
    },
    {
      name: 'Meera Nair',
      email: 'meera.nair@example.in',
      phone: '+91 98450 32118',
      city: 'Bengaluru',
      state: 'Karnataka',
      total_orders: 2,
      total_spent: 2598,
      last_order_at: daysAgoIso(3),
    },
    {
      name: 'Rhea Kapoor',
      email: 'rhea.kapoor@example.in',
      phone: '+91 98111 77420',
      city: 'New Delhi',
      state: 'Delhi',
      total_orders: 1,
      total_spent: 999,
      last_order_at: daysAgoIso(2),
    },
    {
      name: 'Kavya Iyer',
      email: 'kavya.iyer@example.in',
      phone: '+91 98402 61209',
      city: 'Chennai',
      state: 'Tamil Nadu',
      total_orders: 1,
      total_spent: 1499,
      last_order_at: daysAgoIso(6),
    },
    {
      name: 'Diya Deshmukh',
      email: 'diya.deshmukh@example.in',
      phone: '+91 97654 88321',
      city: 'Pune',
      state: 'Maharashtra',
      total_orders: 1,
      total_spent: 1148,
      last_order_at: daysAgoIso(11),
    },
  ];

  const customerIds: Record<string, number> = {};
  for (const c of sampleCustomers) {
    const res = insertCustomer.run(
      c.name,
      c.email,
      c.phone,
      c.city,
      c.state,
      c.total_orders,
      c.total_spent,
      c.last_order_at,
      daysAgoIso(20)
    );
    customerIds[c.email] = Number(res.lastInsertRowid);
  }

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, customer_id, customer_name, customer_email, customer_phone,
      address_line1, address_line2, locality, city, state, pincode, landmark,
      payment_method, payment_status, status, subtotal, shipping_fee, discount_amount,
      coupon_code, total, gift_message, courier_name, tracking_number, is_demo,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, item_type, name, sku, variant, image,
      unit_price, quantity, line_total, personalisation_note, custom_box_json
    ) VALUES (?, ?, 'product', ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  `);

  const insertHistory = db.prepare(`
    INSERT INTO order_status_history (order_id, status, note, updated_by, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const sampleOrders = [
    {
      order_number: 'SN-2049',
      email: 'ananya.sharma@example.in',
      name: 'Ananya Sharma',
      phone: '+91 98201 44510',
      line1: 'Flat 402, Gulmohar Heights',
      line2: 'Pali Hill Road',
      locality: 'Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      landmark: 'Near Bandra Gymkhana',
      payment_method: 'pending_payment',
      payment_status: 'unpaid',
      status: 'processing',
      subtotal: 1798,
      shipping_fee: 0,
      discount_amount: 180,
      coupon_code: 'MEMORIES10',
      total: 1618,
      gift_message: 'Happy Birthday, Tara! Wishing you a year of little joys.',
      courier_name: 'Delhivery Boutique',
      tracking_number: '',
      daysAgo: 1,
      items: [
        { slug: 'minimal-gold-pendant-necklace', qty: 1, variant: 'Warm Gold' },
        { slug: 'luxury-self-care-hamper', qty: 1, variant: 'Lavender Velvet' },
      ],
      history: [
        { status: 'pending', note: 'Order placed online (pending payment)', by: 'Customer', daysAgo: 1 },
        { status: 'confirmed', note: 'Confirmed by SN STORE studio', by: 'Atelier Admin', daysAgo: 1 },
        { status: 'processing', note: 'Handwriting gift card & ribbon packing', by: 'Atelier Admin', daysAgo: 0.4 },
      ],
    },
    {
      order_number: 'SN-2048',
      email: 'meera.nair@example.in',
      name: 'Meera Nair',
      phone: '+91 98450 32118',
      line1: '18, Indiranagar 12th Main',
      line2: 'HAL 2nd Stage',
      locality: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      landmark: 'Opp. Toit',
      payment_method: 'pending_payment',
      payment_status: 'unpaid',
      status: 'delivered',
      subtotal: 1799,
      shipping_fee: 0,
      discount_amount: 0,
      coupon_code: null,
      total: 1799,
      gift_message: 'Happy 3rd Anniversary, love!',
      courier_name: 'BlueDart Express',
      tracking_number: 'BD84920144IN',
      daysAgo: 5,
      items: [{ slug: 'anniversary-special-hamper', qty: 1, variant: 'Blush & Rose Gold' }],
      history: [
        { status: 'pending', note: 'Order placed', by: 'Customer', daysAgo: 5 },
        { status: 'confirmed', note: 'Studio order confirmed', by: 'Atelier Admin', daysAgo: 4.8 },
        { status: 'processing', note: 'Packed with lavender wax seal', by: 'Atelier Admin', daysAgo: 4.3 },
        { status: 'shipped', note: 'Dispatched via BlueDart Express', by: 'Atelier Admin', daysAgo: 3.5 },
        { status: 'delivered', note: 'Delivered by courier partner', by: 'Courier Partner', daysAgo: 2 },
      ],
    },
    {
      order_number: 'SN-2047',
      email: 'rhea.kapoor@example.in',
      name: 'Rhea Kapoor',
      phone: '+91 98111 77420',
      line1: 'B-24 Greater Kailash Part I',
      line2: '',
      locality: 'GK-1',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110048',
      landmark: 'Near M Block Market',
      payment_method: 'pending_payment',
      payment_status: 'unpaid',
      status: 'shipped',
      subtotal: 999,
      shipping_fee: 0,
      discount_amount: 0,
      coupon_code: null,
      total: 999,
      gift_message: '',
      courier_name: 'Delhivery Air',
      tracking_number: 'DLV9928412IN',
      daysAgo: 2,
      items: [
        { slug: 'heart-layered-necklace', qty: 1, variant: 'Champagne Gold' },
        { slug: 'golden-hoop-earrings', qty: 1, variant: 'Classic Gold' },
      ],
      history: [
        { status: 'pending', note: 'Order placed', by: 'Customer', daysAgo: 2 },
        { status: 'confirmed', note: 'Verified via studio WhatsApp', by: 'Atelier Admin', daysAgo: 1.9 },
        { status: 'processing', note: 'Jewellery inspected & packed', by: 'Atelier Admin', daysAgo: 1.5 },
        { status: 'shipped', note: 'In transit to New Delhi hub', by: 'Atelier Admin', daysAgo: 1 },
      ],
    },
    {
      order_number: 'SN-2046',
      email: 'kavya.iyer@example.in',
      name: 'Kavya Iyer',
      phone: '+91 98402 61209',
      line1: '7, Boat Club Road',
      line2: 'RA Puram',
      locality: 'Adyar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600028',
      landmark: '',
      payment_method: 'pending_payment',
      payment_status: 'unpaid',
      status: 'delivered',
      subtotal: 1499,
      shipping_fee: 0,
      discount_amount: 0,
      coupon_code: null,
      total: 1499,
      gift_message: 'For Amma — Engraved initials K.I.',
      courier_name: 'BlueDart Express',
      tracking_number: 'BD84810023IN',
      daysAgo: 8,
      items: [{ slug: 'personalised-gift-box', qty: 1, variant: 'Rose Gold Locket' }],
      history: [
        { status: 'pending', note: 'Order placed', by: 'Customer', daysAgo: 8 },
        { status: 'confirmed', note: 'Engraving specification approved', by: 'Atelier Admin', daysAgo: 7.5 },
        { status: 'processing', note: 'Custom locket engraved & packed', by: 'Atelier Admin', daysAgo: 7 },
        { status: 'shipped', note: 'Dispatched from Mumbai studio', by: 'Atelier Admin', daysAgo: 6.5 },
        { status: 'delivered', note: 'Delivered in Chennai', by: 'Courier Partner', daysAgo: 4.5 },
      ],
    },
    {
      order_number: 'SN-2045',
      email: 'diya.deshmukh@example.in',
      name: 'Diya Deshmukh',
      phone: '+91 97654 88321',
      line1: '104, Koregaon Park Lane 5',
      line2: '',
      locality: 'Koregaon Park',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      landmark: 'Near Osho Garden',
      payment_method: 'pending_payment',
      payment_status: 'unpaid',
      status: 'delivered',
      subtotal: 1148,
      shipping_fee: 0,
      discount_amount: 0,
      coupon_code: null,
      total: 1148,
      gift_message: '',
      courier_name: 'Delhivery Surface',
      tracking_number: 'DLV9911034IN',
      daysAgo: 12,
      items: [
        { slug: 'mini-birthday-hamper', qty: 1, variant: 'Blush Pink Box' },
        { slug: 'korean-flower-earrings', qty: 1, variant: 'Blush Petal' },
      ],
      history: [
        { status: 'pending', note: 'Order placed', by: 'Customer', daysAgo: 12 },
        { status: 'confirmed', note: 'Confirmed', by: 'Atelier Admin', daysAgo: 11.7 },
        { status: 'processing', note: 'Packed', by: 'Atelier Admin', daysAgo: 11.2 },
        { status: 'shipped', note: 'Shipped to Pune', by: 'Atelier Admin', daysAgo: 10.5 },
        { status: 'delivered', note: 'Delivered', by: 'Courier Partner', daysAgo: 9 },
      ],
    },
    {
      order_number: 'SN-2044',
      email: 'meera.nair@example.in',
      name: 'Meera Nair',
      phone: '+91 98450 32118',
      line1: '18, Indiranagar 12th Main',
      line2: 'HAL 2nd Stage',
      locality: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      landmark: 'Opp. Toit',
      payment_method: 'pending_payment',
      payment_status: 'unpaid',
      status: 'delivered',
      subtotal: 799,
      shipping_fee: 0,
      discount_amount: 0,
      coupon_code: null,
      total: 799,
      gift_message: 'Little surprise for Maya',
      courier_name: 'BlueDart Express',
      tracking_number: 'BD84722100IN',
      daysAgo: 16,
      items: [
        { slug: 'rose-gold-bracelet', qty: 1, variant: 'Rose Gold' },
        { slug: 'twin-bead-open-ring-set', qty: 1, variant: 'Gold-Tone Finish' },
      ],
      history: [
        { status: 'pending', note: 'Order placed', by: 'Customer', daysAgo: 16 },
        { status: 'confirmed', note: 'Confirmed', by: 'Atelier Admin', daysAgo: 15.8 },
        { status: 'delivered', note: 'Delivered', by: 'Courier Partner', daysAgo: 13 },
      ],
    },
  ];

  const prodLookup = db.prepare('SELECT id, name, sku, price, images_json FROM products WHERE slug = ?');

  for (const ord of sampleOrders) {
    const createdAt = daysAgoIso(ord.daysAgo);
    const updatedAt = daysAgoIso(ord.history[ord.history.length - 1].daysAgo);
    const ordRes = insertOrder.run(
      ord.order_number,
      customerIds[ord.email] ?? null,
      ord.name,
      ord.email,
      ord.phone,
      ord.line1,
      ord.line2,
      ord.locality,
      ord.city,
      ord.state,
      ord.pincode,
      ord.landmark,
      ord.payment_method,
      ord.payment_status,
      ord.status,
      ord.subtotal,
      ord.shipping_fee,
      ord.discount_amount,
      ord.coupon_code,
      ord.total,
      ord.gift_message,
      ord.courier_name,
      ord.tracking_number,
      createdAt,
      updatedAt
    );
    const orderId = Number(ordRes.lastInsertRowid);

    for (const item of ord.items) {
      const pRow = prodLookup.get(item.slug) as
        | { id: number; name: string; sku: string; price: number; images_json: string }
        | undefined;
      if (!pRow) continue;
      const imgs = JSON.parse(pRow.images_json) as string[];
      insertOrderItem.run(
        orderId,
        pRow.id,
        pRow.name,
        pRow.sku,
        item.variant,
        imgs[0] ?? '/images/hero-editorial.jpg',
        pRow.price,
        item.qty,
        pRow.price * item.qty,
        ord.gift_message
      );
    }

    for (const h of ord.history) {
      insertHistory.run(orderId, h.status, h.note, h.by, daysAgoIso(h.daysAgo));
    }
  }

  // 6. Customer Reviews start empty — only verified delivered orders can publish reviews.

  // 7. Seed Support Inquiry
  db.prepare(`
    INSERT INTO support_messages (
      name, email, phone, subject, order_number, message, status, admin_reply, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'open', '', ?, ?)
  `).run(
    'Priya Kulkarni',
    'priya.k@example.in',
    '+91 98230 11842',
    'Bulk wedding bridesmaid hampers inquiry',
    '',
    'Hello SN STORE team! Could you curate 12 blush-pink personalised gift hampers for a bridesmaid lunch next month?',
    daysAgoIso(1),
    daysAgoIso(1)
  );

  // 8. Seed Site Content & Store Settings
  const insertContent = db.prepare(`
    INSERT INTO site_content (key, value_json, updated_at) VALUES (?, ?, ?)
  `);
  insertContent.run('site_content', JSON.stringify(DEFAULT_SITE_CONTENT), now.toISOString());
  insertContent.run('store_settings', JSON.stringify(DEFAULT_STORE_SETTINGS), now.toISOString());

  // 9. Seed Admin Users (Super Admin + Catalog Curator)
  const defaultEmail = (process.env.ADMIN_DEFAULT_EMAIL || 'atelier@snstore.in').trim().toLowerCase();
  const defaultPass = process.env.ADMIN_DEFAULT_PASSWORD || 'SnAtelier#2026!';
  const allPerms: AdminPermission[] = [
    'analytics',
    'products',
    'categories',
    'orders',
    'customers',
    'coupons',
    'reports',
    'content',
    'support',
    'settings',
  ];

  const insertAdmin = db.prepare(`
    INSERT INTO admin_users (name, email, password_hash, role, permissions_json, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);

  insertAdmin.run(
    'Nandini Sharma (Founder)',
    defaultEmail,
    hashPassword(defaultPass),
    'super_admin',
    JSON.stringify(allPerms),
    now.toISOString()
  );

  const curatorPerms: AdminPermission[] = ['analytics', 'products', 'categories', 'orders', 'support'];
  insertAdmin.run(
    'Sanya Verma (Curator)',
    'curator@snstore.in',
    hashPassword('Curator#2026!'),
    'catalog_manager',
    JSON.stringify(curatorPerms),
    now.toISOString()
  );

  ensureCatalogueHierarchyAndSampleProducts(db);
}

registerSeeder(seedIfEmpty);
