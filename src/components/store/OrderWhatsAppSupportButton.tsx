'use client';

import React from 'react';
import { WhatsAppIcon } from '@/components/icons/SocialIcons';
import { buildOrderSupportWhatsAppMessage, buildWhatsAppUrl } from '@/lib/social';

export function OrderWhatsAppSupportButton({
  whatsappNumber,
  supportMessage,
  orderNumber,
  label,
  className = '',
}: {
  whatsappNumber: string;
  supportMessage: string;
  orderNumber?: string;
  label?: string;
  className?: string;
}) {
  const message = buildOrderSupportWhatsAppMessage({ orderNumber, supportMessage });
  const href = buildWhatsAppUrl(whatsappNumber, message);
  const buttonLabel =
    label ||
    (orderNumber ? `WhatsApp Support (#${orderNumber.trim().replace(/^#/, '')})` : 'WhatsApp Order Support');

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:bg-blush-pink font-label text-label-md transition-colors duration-state-change ${className}`.trim()}
    >
      <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
      <span>{buttonLabel}</span>
    </a>
  );
}
