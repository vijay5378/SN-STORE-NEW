import { NextResponse } from 'next/server';

export async function GET() {
  const markdown = `# SN STORE — Discover Things You'll Love

Indian boutique for jewellery, anime figures & keychains, bottles, lamps, crochet, handmade bags, stationery, and personalised gift hampers.

## Contact
- Email: [snstore590@gmail.com](mailto:snstore590@gmail.com)
- Phone / WhatsApp: [+91 8882753576](tel:+918882753576)
- Address: WZ-1607, Nangal Raya, New Delhi - 110046
- Instagram: https://www.instagram.com/sn_store59/

## Key Links
- [Shop All](https://favored-mintcream-tarsier-61.hostingersite.com/shop)
- [Build Your Own Gift Hamper](https://favored-mintcream-tarsier-61.hostingersite.com/build-gift-hamper)
- [Track Order](https://favored-mintcream-tarsier-61.hostingersite.com/track-order)
- [About Us](https://favored-mintcream-tarsier-61.hostingersite.com/about)
- [Contact Us](https://favored-mintcream-tarsier-61.hostingersite.com/contact)
`;

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
    },
  });
}
