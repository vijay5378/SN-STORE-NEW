import type { StoreSettings } from './types';

export const DEFAULT_INSTAGRAM_USERNAME = '@sn_store59';
export const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/sn_store59/';
export const DEFAULT_WHATSAPP_NUMBER = '8882753576';
export const DEFAULT_WHATSAPP_WELCOME_MESSAGE =
  'Hello SN STORE! I would love to explore your anime collectibles, jewellery, accessories and curated gift hampers.';
export const DEFAULT_WHATSAPP_SUPPORT_MESSAGE =
  'Hello SN STORE Support! I need help with my order or enquiry.';

const FALLBACK_STORE_SETTINGS: StoreSettings = {
  storeName: 'SN STORE',
  tagline: 'Discover Things You\'ll Love.',
  supportEmail: 'snstore590@gmail.com',
  supportPhone: '+91 8882753576',
  supportHours: 'Mon–Sat, 10 AM – 7 PM IST',
  studioAddress: 'WZ-1607, Nangal Raya, New Delhi - 110046',
  freeShippingThreshold: 699,
  standardShippingFee: 69,
  razorpayEnabled: false,
  razorpaySandboxMode: false,
  gstIncludedNote: 'Inclusive of all taxes',
  instagramUsername: DEFAULT_INSTAGRAM_USERNAME,
  instagramUrl: DEFAULT_INSTAGRAM_URL,
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  whatsappWelcomeMessage: DEFAULT_WHATSAPP_WELCOME_MESSAGE,
  whatsappSupportMessage: DEFAULT_WHATSAPP_SUPPORT_MESSAGE,
};

const SCHEMELESS_INSTAGRAM_RE = /^(www\.)?(instagram\.com|instagr\.am)(\/|$)/i;
const INSTAGRAM_USERNAME_RE = /^[a-zA-Z0-9._]{1,30}$/;
const INSTAGRAM_HOSTNAME_RE = /(^|\.)instagram\.com$/i;
const INSTAGR_AM_HOSTNAME_RE = /^instagr\.am$/i;

export function prependHttpsIfSchemelessInstagramUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (SCHEMELESS_INSTAGRAM_RE.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function normalizeInstagramUsername(raw: string): string {
  const clean = (raw || '').trim().replace(/^@+/, '');
  if (!clean) return DEFAULT_INSTAGRAM_USERNAME;
  return `@${clean}`;
}

export function isValidInstagramUsername(raw: string): boolean {
  const clean = (raw || '').trim().replace(/^@+/, '');
  return INSTAGRAM_USERNAME_RE.test(clean);
}

function isAllowedInstagramHostname(hostname: string): boolean {
  return INSTAGRAM_HOSTNAME_RE.test(hostname) || INSTAGR_AM_HOSTNAME_RE.test(hostname);
}

export function normalizeInstagramUrl(raw: string, fallbackUsername?: string): string {
  const candidate = prependHttpsIfSchemelessInstagramUrl(raw);
  if (!candidate) {
    const cleanFallback = (fallbackUsername || 'sn_store59').trim().replace(/^@+/, '');
    if (INSTAGRAM_USERNAME_RE.test(cleanFallback)) {
      return `https://www.instagram.com/${cleanFallback}/`;
    }
    return DEFAULT_INSTAGRAM_URL;
  }

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      isAllowedInstagramHostname(parsed.hostname)
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall through to default URL
  }

  return DEFAULT_INSTAGRAM_URL;
}

export function isValidInstagramUrl(raw: string): boolean {
  const candidate = prependHttpsIfSchemelessInstagramUrl(raw);
  if (!candidate) return false;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    return isAllowedInstagramHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function normalizeIndianWhatsAppNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  if (digits.length === 10) {
    return digits;
  }
  return DEFAULT_WHATSAPP_NUMBER;
}

export function isValidIndianWhatsAppNumber(raw: string): boolean {
  const digits = (raw || '').replace(/\D/g, '');
  return (
    digits.length === 10 ||
    (digits.length === 12 && digits.startsWith('91')) ||
    (digits.length === 11 && digits.startsWith('0'))
  );
}

export function formatWhatsAppE164Digits(raw: string): string {
  return `91${normalizeIndianWhatsAppNumber(raw)}`;
}

export function formatWhatsAppDisplayNumber(raw: string): string {
  const normalized = normalizeIndianWhatsAppNumber(raw);
  return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`;
}

export function buildWhatsAppUrl(whatsappNumber: string, message?: string): string {
  const base = `https://wa.me/${formatWhatsAppE164Digits(whatsappNumber)}`;
  const trimmed = message?.trim();
  return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
}

export interface WhatsAppQuickAction {
  id: 'welcome' | 'product' | 'hamper' | 'order-support';
  label: string;
  description: string;
  href: string;
}

export function buildWhatsAppQuickActions(
  settings: Pick<
    StoreSettings,
    'whatsappNumber' | 'whatsappWelcomeMessage' | 'whatsappSupportMessage'
  >
): WhatsAppQuickAction[] {
  const welcomeMsg = settings.whatsappWelcomeMessage?.trim() || DEFAULT_WHATSAPP_WELCOME_MESSAGE;
  const supportMsg = settings.whatsappSupportMessage?.trim() || DEFAULT_WHATSAPP_SUPPORT_MESSAGE;

  return [
    {
      id: 'welcome',
      label: 'General Welcome Enquiry',
      description: 'Chat with our boutique team',
      href: buildWhatsAppUrl(settings.whatsappNumber, welcomeMsg),
    },
    {
      id: 'product',
      label: 'Product Questions',
      description: 'Collectibles, sizing, finishes & product details',
      href: buildWhatsAppUrl(
        settings.whatsappNumber,
        'Hello SN STORE! I have a question about a product in your collection.'
      ),
    },
    {
      id: 'hamper',
      label: 'Gift Hamper Enquiries',
      description: 'Custom gift hampers & bulk orders',
      href: buildWhatsAppUrl(
        settings.whatsappNumber,
        'Hello SN STORE! I would like to enquire about your curated gift hampers and Build Your Own Gift Hamper options.'
      ),
    },
    {
      id: 'order-support',
      label: 'Order Support',
      description: 'Help with an existing order',
      href: buildWhatsAppUrl(settings.whatsappNumber, supportMsg),
    },
  ];
}

export function buildProductWhatsAppMessage(input: {
  productName: string;
  sku?: string;
  variant?: string;
}): string {
  const productName = input.productName.trim();
  const variant = input.variant?.trim();
  const sku = input.sku?.trim();
  return `Hello SN STORE! I'm interested in "${productName}"${variant ? ` (${variant})` : ''}${sku ? ` [SKU: ${sku}]` : ''}. Could you share more details?`;
}

export function buildOrderSupportWhatsAppMessage(input: {
  orderNumber?: string;
  supportMessage?: string;
}): string {
  const prefix = (input.supportMessage || DEFAULT_WHATSAPP_SUPPORT_MESSAGE).trim();
  const cleanOrder = (input.orderNumber || '').trim().toUpperCase().replace(/^#/, '');
  if (cleanOrder) {
    return `${prefix} Regarding Order #${cleanOrder}.`;
  }
  return prefix;
}

export function normalizeStoreSettings(raw: Partial<StoreSettings>): StoreSettings {
  const definedRaw = Object.fromEntries(
    Object.entries(raw || {}).filter(([, v]) => v !== undefined && v !== null)
  ) as Partial<StoreSettings>;

  const merged: StoreSettings = {
    ...FALLBACK_STORE_SETTINGS,
    ...definedRaw,
  };

  const instagramUsername =
    typeof definedRaw.instagramUsername === 'string' && definedRaw.instagramUsername.trim()
      ? normalizeInstagramUsername(definedRaw.instagramUsername)
      : DEFAULT_INSTAGRAM_USERNAME;

  const instagramUrl =
    typeof definedRaw.instagramUrl === 'string' && definedRaw.instagramUrl.trim()
      ? normalizeInstagramUrl(definedRaw.instagramUrl, instagramUsername)
      : normalizeInstagramUrl('', instagramUsername);

  const whatsappNumber =
    typeof definedRaw.whatsappNumber === 'string' && definedRaw.whatsappNumber.trim()
      ? normalizeIndianWhatsAppNumber(definedRaw.whatsappNumber)
      : DEFAULT_WHATSAPP_NUMBER;

  const whatsappWelcomeMessage =
    typeof definedRaw.whatsappWelcomeMessage === 'string' && definedRaw.whatsappWelcomeMessage.trim()
      ? definedRaw.whatsappWelcomeMessage.trim()
      : DEFAULT_WHATSAPP_WELCOME_MESSAGE;

  const whatsappSupportMessage =
    typeof definedRaw.whatsappSupportMessage === 'string' && definedRaw.whatsappSupportMessage.trim()
      ? definedRaw.whatsappSupportMessage.trim()
      : DEFAULT_WHATSAPP_SUPPORT_MESSAGE;

  return {
    ...merged,
    instagramUsername,
    instagramUrl,
    whatsappNumber,
    whatsappWelcomeMessage,
    whatsappSupportMessage,
  };
}

export type SocialSettingsFields = Pick<
  StoreSettings,
  | 'instagramUsername'
  | 'instagramUrl'
  | 'whatsappNumber'
  | 'whatsappWelcomeMessage'
  | 'whatsappSupportMessage'
>;

export function validateSocialSettingsInput(
  input: Partial<StoreSettings>
): { valid: true; normalized: SocialSettingsFields } | { valid: false; error: string } {
  const rawUsername = typeof input.instagramUsername === 'string' ? input.instagramUsername : '';
  if (!isValidInstagramUsername(rawUsername)) {
    return {
      valid: false,
      error:
        'Please enter a valid Instagram username (1–30 characters: letters, numbers, dots, or underscores).',
    };
  }

  const rawUrl = typeof input.instagramUrl === 'string' ? input.instagramUrl : '';
  if (!isValidInstagramUrl(rawUrl)) {
    return {
      valid: false,
      error:
        'Please enter a valid Instagram profile URL (e.g. https://www.instagram.com/sn_store59/).',
    };
  }

  const rawPhone = typeof input.whatsappNumber === 'string' ? input.whatsappNumber : '';
  if (!isValidIndianWhatsAppNumber(rawPhone)) {
    return {
      valid: false,
      error:
        'Please enter a valid 10-digit Indian WhatsApp number (optional +91, 91, or 0 prefix).',
    };
  }

  const welcome =
    typeof input.whatsappWelcomeMessage === 'string' ? input.whatsappWelcomeMessage.trim() : '';
  if (!welcome) {
    return {
      valid: false,
      error: 'WhatsApp welcome message cannot be empty.',
    };
  }
  if (welcome.length > 500) {
    return {
      valid: false,
      error: 'WhatsApp welcome message must be 500 characters or fewer.',
    };
  }

  const support =
    typeof input.whatsappSupportMessage === 'string' ? input.whatsappSupportMessage.trim() : '';
  if (!support) {
    return {
      valid: false,
      error: 'Customer support message cannot be empty.',
    };
  }
  if (support.length > 500) {
    return {
      valid: false,
      error: 'Customer support message must be 500 characters or fewer.',
    };
  }

  return {
    valid: true,
    normalized: {
      instagramUsername: normalizeInstagramUsername(rawUsername),
      instagramUrl: normalizeInstagramUrl(rawUrl, rawUsername),
      whatsappNumber: normalizeIndianWhatsAppNumber(rawPhone),
      whatsappWelcomeMessage: welcome,
      whatsappSupportMessage: support,
    },
  };
}
