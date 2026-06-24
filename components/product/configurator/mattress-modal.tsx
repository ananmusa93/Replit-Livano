'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AddonItem } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick, formatPrice } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';

/** Mattress picker — single option for now (data-driven via the add-on item). */
export function MattressModal({
  item,
  onConfirm,
  onClose,
  locale,
}: {
  item: AddonItem;
  onConfirm: () => void;
  onClose: () => void;
  locale: Locale;
}) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-sand-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sand-200 px-5 py-4">
          <h3 className="text-lg font-bold text-ink">{locale === 'he' ? 'בחר מזרן' : 'Choose Your Mattress'}</h3>
          <button
            onClick={onClose}
            aria-label={locale === 'he' ? 'סגור' : 'Close'}
            className="grid h-9 w-9 place-items-center rounded-full border border-sand-200 text-ink-muted transition-all duration-200 hover:rotate-90 hover:bg-sand-100 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <div className="flex items-start gap-3 rounded-xl border border-clay bg-clay/5 p-4">
            {item.image && (
              <img src={imageUrl(item.image)} alt={pick(item.title, locale)} className="h-16 w-16 rounded-lg object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{pick(item.title, locale)}</p>
              {item.description && (
                <p className="whitespace-pre-line text-sm text-ink-muted">{pick(item.description, locale)}</p>
              )}
            </div>
            <span className="shrink-0 text-sm font-semibold text-ink">+{formatPrice(item.price, locale)}</span>
          </div>
          <p className="text-xs text-ink-muted">
            {locale === 'he' ? 'אפשרויות מזרן נוספות יהיו זמינות בקרוב.' : 'More mattress options will be available soon.'}
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-sand-200 bg-sand-100/60 px-5 py-4">
          <button
            onClick={onClose}
            className="rounded-xl border border-sand-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-sand-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {locale === 'he' ? 'ביטול' : 'Cancel'}
          </button>
          <button
            onClick={onConfirm}
            className="rounded-xl bg-clay px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-clay-dark hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {locale === 'he' ? 'אישור מזרן' : 'Confirm Mattress'}
          </button>
        </div>
      </div>
    </div>
  );
}
