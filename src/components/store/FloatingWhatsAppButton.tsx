'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { WhatsAppIcon } from '@/components/icons/SocialIcons';
import {
  buildWhatsAppQuickActions,
  formatWhatsAppDisplayNumber,
} from '@/lib/social';

export interface FloatingWhatsAppButtonProps {
  whatsappNumber: string;
  whatsappWelcomeMessage: string;
  whatsappSupportMessage: string;
}

export function FloatingWhatsAppButton({
  whatsappNumber,
  whatsappWelcomeMessage,
  whatsappSupportMessage,
}: FloatingWhatsAppButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const quickActions = buildWhatsAppQuickActions({
    whatsappNumber,
    whatsappWelcomeMessage,
    whatsappSupportMessage,
  });
  const displayNumber = formatWhatsAppDisplayNumber(whatsappNumber);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    function handlePointerOutside(e: MouseEvent | TouchEvent) {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerOutside);
    document.addEventListener('touchstart', handlePointerOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerOutside);
      document.removeEventListener('touchstart', handlePointerOutside);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="fixed right-4 bottom-20 md:right-6 md:bottom-6 z-40 no-print flex flex-col items-end gap-2.5"
    >
      {open && (
        <div
          id="whatsapp-quick-menu"
          role="region"
          aria-label="WhatsApp quick actions"
          className="w-[min(19rem,calc(100vw-2rem))] rounded-md bg-surface-container-lowest border border-outline-variant shadow-atelier p-3 flex flex-col gap-2.5"
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-outline-variant">
            <div className="min-w-0">
              <p className="font-headline text-title-md text-on-surface leading-tight">
                Chat with SN STORE
              </p>
              <p className="font-label text-label-sm text-on-surface-variant tabular-nums mt-0.5">
                WhatsApp · {displayNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp quick menu"
              className="w-7 h-7 rounded-full border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors duration-state-change shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="flex flex-col gap-1.5">
            {quickActions.map((action) => (
              <li key={action.id}>
                <a
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="group flex items-center justify-between gap-2 rounded-sm border border-outline-variant bg-surface px-3 py-2 hover:border-primary hover:bg-blush-pink/40 transition-colors duration-state-change"
                >
                  <div className="min-w-0">
                    <p className="font-title text-body-md font-semibold text-on-surface group-hover:text-primary leading-snug">
                      {action.label}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant leading-snug">
                      {action.description}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-on-surface-variant group-hover:text-primary shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="whatsapp-quick-menu"
        aria-label="Open WhatsApp quick actions"
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] text-white hover:bg-[#1EB856] shadow-atelier flex items-center justify-center transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>
    </div>
  );
}
