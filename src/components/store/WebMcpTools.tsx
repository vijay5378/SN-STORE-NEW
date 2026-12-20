'use client';

import { useEffect } from 'react';
import { DEFAULT_INSTAGRAM_URL, DEFAULT_WHATSAPP_NUMBER } from '@/lib/social';

interface ModelContextTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => Promise<unknown>;
}

interface NavigatorWithModelContext extends Navigator {
  modelContext?: {
    registerTool?: (tool: ModelContextTool) => void;
  };
}

export function WebMcpTools() {
  useEffect(() => {
    const nav = navigator as NavigatorWithModelContext;
    const register = nav?.modelContext?.registerTool;
    if (typeof register !== 'function') return;

    try {
      register.call(nav.modelContext, {
        name: 'search_sn_store_products',
        description: 'Search SN STORE products by keyword or category.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search keyword (e.g. necklace, ring, anime, keychain)' },
          },
          required: ['query'],
        },
        execute: async (args) => {
          const q = encodeURIComponent(String(args.query ?? ''));
          const res = await fetch(`/api/products?q=${q}`);
          return res.json();
        },
      });

      register.call(nav.modelContext, {
        name: 'get_sn_store_contact',
        description: 'Get official SN STORE contact details, address, and support links.',
        inputSchema: { type: 'object', properties: {} },
        execute: async () => ({
          storeName: 'SN STORE',
          email: 'snstore590@gmail.com',
          phone: `+91 ${DEFAULT_WHATSAPP_NUMBER}`,
          whatsappUrl: `https://wa.me/91${DEFAULT_WHATSAPP_NUMBER}`,
          address: 'WZ-1607, Nangal Raya, New Delhi - 110046',
          instagram: DEFAULT_INSTAGRAM_URL,
        }),
      });
    } catch {
      // Ignore if browser modelContext rejects duplicate registration
    }
  }, []);

  return null;
}
