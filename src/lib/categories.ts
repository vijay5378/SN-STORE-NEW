export interface CategoryTreeNode {
  name: string;
  slug: string;
  description: string;
  image: string;
  subcategories: {
    name: string;
    slug: string;
    description: string;
    image: string;
  }[];
}

export const MAIN_CATEGORY_TREE: CategoryTreeNode[] = [
  {
    name: 'Jewellery',
    slug: 'jewellery',
    description: 'Delicate anti-tarnish rings, layered necklaces, bracelets, and Korean-inspired earrings.',
    image: '/images/necklaces-minimal-gold.jpg',
    subcategories: [
      {
        name: 'Rings',
        slug: 'rings',
        description: 'Adjustable gold-tone open rings, crystal tulip bands, and dainty stacking rings.',
        image: '/images/sn-ring-01.jpg',
      },
      {
        name: 'Necklaces',
        slug: 'necklaces',
        description: 'Minimal gold pendants, heart lockets, and pearl necklaces.',
        image: '/images/necklace-pearl-heart.jpg',
      },
      {
        name: 'Bracelets',
        slug: 'bracelets',
        description: 'Rose gold slider chains, charm bracelets, and everyday wristwear.',
        image: '/images/bracelets-rose-gold.jpg',
      },
      {
        name: 'Earrings',
        slug: 'earrings',
        description: 'Sculpted golden hoops, Korean floral studs, and lightweight statement drops.',
        image: '/images/earrings-golden-hoops.jpg',
      },
      {
        name: "Men's Rings",
        slug: 'mens-rings',
        description: 'Bold oxidized silver, gothic, and statement rings for men.',
        image: '/images/mens-ring-gothic-crown.jpg',
      },
    ],
  },
  {
    name: 'Anime Figures',
    slug: 'anime-figures',
    description: 'Stylized anime statues, desk collectibles, and character acrylic & enamel keychains.',
    image: '/images/anime-figures-collectibles.jpg',
    subcategories: [
      {
        name: 'Anime Statues',
        slug: 'anime-statues',
        description: 'Matte collector chibi figures and pastel shrine desk statues.',
        image: '/images/anime-statue-tanjiro.jpg',
      },
      {
        name: 'Anime Keychains',
        slug: 'anime-keychains',
        description: 'Character acrylic charms, enamel bag tags, and collectible keychains.',
        image: '/images/anime-character-merch.jpg',
      },
    ],
  },
  {
    name: 'Bottles',
    slug: 'bottles',
    description: 'Cute 3D animal-head water bottles and aesthetic everyday hydration bottles.',
    image: '/images/bottle-giraffe-yellow.jpg',
    subcategories: [],
  },
  {
    name: 'Lamps',
    slug: 'lamps',
    description: 'Cute character night lamps with a soft, cozy warm LED glow.',
    image: '/images/lamp-kawaii-unicorn.jpg',
    subcategories: [],
  },
  {
    name: 'Crochet',
    slug: 'crochet',
    description: 'Hand-knotted yarn keychains, everlasting crochet flowers, and hair accessories.',
    image: '/images/cat-crochet-flowers.jpg',
    subcategories: [
      {
        name: 'Crochet Keychains',
        slug: 'crochet-keychains',
        description: 'Handmade crochet plushie & strawberry bag charms with gold clasps.',
        image: '/images/cat-crochet-keychains.jpg',
      },
      {
        name: 'Crochet Flowers',
        slug: 'crochet-flowers',
        description: 'Everlasting hand-crocheted tulip and rose mini gift bouquets.',
        image: '/images/cat-crochet-flowers.jpg',
      },
      {
        name: 'Crochet Hair Accessories',
        slug: 'crochet-hair-accessories',
        description: 'Soft handmade daisy crochet hair clips, claw bands, and scrunchies.',
        image: '/images/cat-crochet-hair.jpg',
      },
    ],
  },
  {
    name: 'Handmade Bags',
    slug: 'handmade-bags',
    description: 'Artisan woven knit mini sling bags, tote bags, and everyday pouches.',
    image: '/images/bag-yellow-blue-hearts.jpg',
    subcategories: [],
  },
  {
    name: 'Toys',
    slug: 'toys',
    description: 'Cute collectible dragon figures, desk companions, and fun gift toys.',
    image: '/images/toy-black-night-fury-dragon.jpg',
    subcategories: [],
  },
  {
    name: 'Stationery',
    slug: 'stationery',
    description: 'Cute notebooks, pastel planners, aesthetic pens, and sticker sets.',
    image: '/images/cat-books.jpg',
    subcategories: [
      {
        name: 'Erasers',
        slug: 'erasers',
        description: 'Cute novelty erasers and fun collectible desk erasers.',
        image: '/images/stationery-katkat-eraser.jpg',
      },
    ],
  },
  {
    name: 'Keychains',
    slug: 'keychains',
    description: 'Cute chibi couple keychains, bag charms, and collectible keyring sets.',
    image: '/images/keychain-blue-hat-couple.jpg',
    subcategories: [],
  },
];

export interface HomepageCategoryTile {
  label: string;
  href: string;
  image: string;
  alt: string;
}

export const HOMEPAGE_CATEGORY_TILES: HomepageCategoryTile[] = [
  {
    label: 'RINGS',
    href: '/shop?category=rings',
    image: '/images/sn-ring-01.jpg',
    alt: 'Gold adjustable rings collection',
  },
  {
    label: "MEN'S RINGS",
    href: '/shop?category=mens-rings',
    image: '/images/mens-ring-gothic-crown.jpg',
    alt: 'Oxidized Gothic Crown & Red Heart Cross Ring',
  },
  {
    label: 'NECKLACES',
    href: '/shop?category=necklaces',
    image: '/images/necklace-pearl-heart.jpg',
    alt: 'Molten Gold & Pearl Heart Pendant Necklace',
  },
  {
    label: 'BRACELETS',
    href: '/shop?category=bracelets',
    image: '/images/bracelet-king-queen-black-silver.jpg',
    alt: 'Her King & His Queen couple link bracelet set',
  },
  {
    label: 'EARRINGS',
    href: '/shop?category=earrings',
    image: '/images/earring-golden-lantern-pearl.jpg',
    alt: 'Glowing golden lantern and pearl drop earrings',
  },
  {
    label: 'ANIME STATUES',
    href: '/shop?category=anime-statues',
    image: '/images/anime-statue-ssb-goku.jpg',
    alt: 'Super Saiyan Blue Goku Mini Statue on translucent red display base',
  },
  {
    label: 'ANIME KEYCHAINS',
    href: '/shop?category=anime-keychains',
    image: '/images/anime-keychain-luffy.jpg',
    alt: 'Monkey D. Luffy Straw Hat One Piece enamel metal keychain',
  },
  {
    label: 'BOTTLES',
    href: '/shop?category=bottles',
    image: '/images/bottle-giraffe-yellow.jpg',
    alt: 'Cute 3D Giraffe Head Water Bottle (Yellow)',
  },
  {
    label: 'LAMPS',
    href: '/shop?category=lamps',
    image: '/images/lamp-kawaii-unicorn.jpg',
    alt: 'Kawaii Pastel Pink Unicorn Night Lamp',
  },
  {
    label: 'CROCHET KEYCHAINS',
    href: '/shop?category=crochet-keychains',
    image: '/images/cat-crochet-keychains.jpg',
    alt: 'Handmade crochet keychains',
  },
  {
    label: 'CROCHET FLOWERS',
    href: '/shop?category=crochet-flowers',
    image: '/images/cat-crochet-flowers.jpg',
    alt: 'Everlasting crochet flower bouquets',
  },
  {
    label: 'CROCHET HAIR ACCESSORIES',
    href: '/shop?category=crochet-hair-accessories',
    image: '/images/cat-crochet-hair.jpg',
    alt: 'Handmade crochet hair clips and scrunchies',
  },
  {
    label: 'HANDMADE BAGS',
    href: '/shop?category=handmade-bags',
    image: '/images/bag-yellow-blue-hearts.jpg',
    alt: 'Pastel Yellow & Sky Blue Hearts Knit Mini Sling Bag',
  },
  {
    label: 'TOYS',
    href: '/shop?category=toys',
    image: '/images/toy-black-night-fury-dragon.jpg',
    alt: 'Black Night Fury Chibi Dragon Toy Figure',
  },
  {
    label: 'STATIONERY',
    href: '/shop?category=stationery',
    image: '/images/stationery-shinchan-peach.jpg',
    alt: 'Peach Sleepy Shinchan Spiral Notebook and cute stationery',
  },
  {
    label: 'KEYCHAINS',
    href: '/shop?category=keychains',
    image: '/images/keychain-blue-hat-couple.jpg',
    alt: 'Blue Hat Summer Couple Keychain Set',
  },
];

export function expandCategorySlugs(slugs: string[]): string[] {
  const expanded = new Set<string>();
  for (const raw of slugs) {
    const clean = raw.trim().toLowerCase();
    if (!clean) continue;
    expanded.add(clean);
    const main = MAIN_CATEGORY_TREE.find((m) => m.slug === clean);
    if (main) {
      for (const sub of main.subcategories) {
        expanded.add(sub.slug);
      }
    }
  }
  return Array.from(expanded);
}

export function getParentCategoryForSlug(slug?: string): { name: string; slug: string } | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  for (const main of MAIN_CATEGORY_TREE) {
    if (main.subcategories.some((sub) => sub.slug === clean)) {
      return { name: main.name, slug: main.slug };
    }
  }
  return null;
}
