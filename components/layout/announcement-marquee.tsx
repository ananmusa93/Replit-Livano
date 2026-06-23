'use client';

import type { CSSProperties } from 'react';

/** Scrolling announcement bar shown directly under the hero. Speed is configurable. */
export function AnnouncementMarquee({
  items,
  speedSeconds = 30,
}: {
  items: string[];
  speedSeconds?: number;
}) {
  if (!items.length) return null;
  const loop = [...items, ...items];

  return (
    <div
      className="overflow-hidden bg-ink py-2.5 text-white"
      style={{ ['--marquee-duration' as keyof CSSProperties]: `${speedSeconds}s` } as CSSProperties}
    >
      <div className="flex w-max animate-marquee items-center">
        {loop.map((text, i) => (
          <span key={i} className="flex items-center text-sm">
            <span className="px-6">{text}</span>
            <span className="text-clay">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
