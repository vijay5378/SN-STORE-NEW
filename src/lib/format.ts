export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function getCardThumbnailSrc(src: string | undefined | null): string {
  if (!src) return '/images/hero-multi-category.jpg';
  const match = src.match(/^(\/images\/sn-ring-\d+)(\.[a-z]+)$/i);
  if (match && !src.includes('-thumb')) {
    return `${match[1]}-thumb.jpg`;
  }
  return src;
}

const RING_ALT_MAP: Record<string, string> = {
  'twin-bead-open-ring-set':
    'Twin Bead Open Ring Set showing teardrop and hexagon gold open-cuff rings in a cream ceramic dish',
  'butterfly-cutout-adjustable-ring':
    'Gold geometric butterfly cutout adjustable ring in a cream ceramic dish',
  'red-tulip-crystal-ring':
    'Gold adjustable ring with red teardrop tulip crystal and green leaf stones in a cream ceramic dish',
  'white-tulip-crystal-ring':
    'Gold adjustable ring with clear teardrop tulip stone and green leaf stones in a cream ceramic dish',
  'double-heart-open-ring':
    'Gold double heart open ring in a cream ceramic dish',
};

export function getProductImageAlt(slug: string, name: string): string {
  return RING_ALT_MAP[slug] || name;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isValidIndianPin(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
}

export function sanitizeSpreadsheetCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvCell(value: unknown): string {
  const str = sanitizeSpreadsheetCell(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const bom = '\uFEFF';
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return bom + lines.join('\r\n');
}
