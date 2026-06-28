'use client';

import { useEffect, useState } from 'react';

/**
 * Thin banner shown while Draft Mode (admin Preview) is active. It reads a READABLE
 * companion cookie (`preview_active`, set by /api/preview) rather than the httpOnly draft
 * cookie — so placing it in the storefront layout does NOT opt every page into dynamic
 * rendering (the home/shop stay static). "Exit preview" clears Draft Mode.
 */
export function DraftBanner() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(document.cookie.split('; ').some((c) => c === 'preview_active=1'));
  }, []);

  if (!on) return null;

  const exit = () => {
    const here = window.location.pathname + window.location.search;
    window.location.href = `/api/preview/disable?redirect=${encodeURIComponent(here)}`;
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 bg-clay px-4 py-2 text-center text-sm text-white">
      <span>Preview mode — showing unpublished drafts.</span>
      <button
        type="button"
        onClick={exit}
        className="rounded-md border border-white/40 px-2.5 py-0.5 text-xs font-medium transition-colors hover:bg-white/15"
      >
        Exit preview
      </button>
    </div>
  );
}
