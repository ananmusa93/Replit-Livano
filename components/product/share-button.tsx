'use client';

import { useState } from 'react';
import { Share2, Check } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';

export function ShareButton({ title, locale }: { title: string; locale: Locale }) {
  const [copied, setCopied] = useState(false);

  const onShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled — ignore */
    }
  };

  return (
    <button
      onClick={onShare}
      className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
    >
      {copied ? <Check className="h-4 w-4 shrink-0 text-emerald-600" /> : <Share2 className="h-4 w-4 shrink-0" />}
      <span className="hidden sm:inline">
        {copied ? (locale === 'he' ? 'הקישור הועתק' : 'Link copied') : locale === 'he' ? 'שיתוף' : 'Share'}
      </span>
    </button>
  );
}
