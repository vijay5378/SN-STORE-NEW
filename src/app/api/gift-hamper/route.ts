import { NextResponse } from 'next/server';
import { getStoreSettings, listGiftBoxOptions, listProducts } from '@/lib/repo/catalog';

export async function GET() {
  try {
    const options = listGiftBoxOptions();
    const products = listProducts({ giftBoxEligible: true, inStockOnly: true });
    const settings = getStoreSettings();
    return NextResponse.json({
      boxes: options.filter((o) => o.option_type === 'box'),
      extras: options.filter((o) => o.option_type === 'extra'),
      packaging: options.filter((o) => o.option_type === 'packaging'),
      products,
      settings,
    });
  } catch (error) {
    console.error('GET /api/gift-hamper error:', error);
    return NextResponse.json({ error: 'Failed to load gift hamper studio options.' }, { status: 500 });
  }
}
