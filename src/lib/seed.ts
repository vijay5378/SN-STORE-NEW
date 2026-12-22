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

// All demo/sample multi-category products permanently removed.
const MULTI_CATEGORY_PRODUCTS: SeedProductSpec[] = [];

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

  for (const p of MULTI_CATEGORY_PRODUCTS) {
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
  // Only real products are seeded; all demo/sample items were permanently removed.
  const products: SeedProductSpec[] = [...REAL_RING_PRODUCTS];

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
    const catId = catIdBySlug[resolveFreshCatSlug(p)] ?? catIdBySlug['rings'];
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
      0, // sales_count starts at 0 — calculated strictly from real orders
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

  // 5. Customers & Orders start empty — populated strictly from real checkouts.
  // 6. Customer Reviews start empty — only verified delivered orders can publish reviews.
  // 7. Support Inquiries start empty — populated strictly from real customer submissions.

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
