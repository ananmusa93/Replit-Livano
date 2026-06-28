import type { BlockType } from '@/lib/blocks/types';

/**
 * Tiny representative preview per block type (Shopify-style) so a block is recognizable
 * at a glance in the builder list. Abstract shapes only — not a live render.
 */

const S = 'block rounded-sm bg-sand-300';

const SHAPES: Partial<Record<BlockType, React.ReactNode>> = {
  hero: (
    <>
      <span className={`${S} h-[18px]`} />
      <span className={`${S} mt-1 h-[5px] w-3/5`} />
    </>
  ),
  'announcement-bar': <span className={`${S} mt-[11px] h-[6px]`} />,
  'category-grid': (
    <div className="mt-[7px] flex gap-[3px]">
      <span className={`${S} h-[18px] flex-1`} />
      <span className={`${S} h-[18px] flex-1`} />
      <span className={`${S} h-[18px] flex-1`} />
    </div>
  ),
  'collection-showcase': (
    <div className="mt-[7px] flex gap-[3px]">
      <span className={`${S} h-[18px] flex-1`} />
      <span className={`${S} h-[18px] flex-1`} />
    </div>
  ),
  'best-sellers': (
    <>
      <div className="mt-[5px] flex gap-[3px]">
        <span className={`${S} h-[14px] flex-1`} />
        <span className={`${S} h-[14px] flex-1`} />
        <span className={`${S} h-[14px] flex-1`} />
      </div>
      <span className={`${S} mt-[3px] h-[3px] w-1/2`} />
    </>
  ),
  testimonials: (
    <>
      <span className={`${S} mt-[8px] h-[4px] w-4/5`} />
      <span className={`${S} mt-[3px] h-[4px] w-[90%]`} />
      <span className={`${S} mt-[3px] h-[4px] w-2/5`} />
    </>
  ),
  'brand-story': (
    <div className="mt-[6px] flex gap-1">
      <span className={`${S} h-[20px] flex-1`} />
      <div className="flex-1">
        <span className={`${S} h-[4px]`} />
        <span className={`${S} mt-[3px] h-[4px]`} />
        <span className={`${S} mt-[3px] h-[4px] w-3/5`} />
      </div>
    </div>
  ),
  'instagram-feed': (
    <div className="mt-[5px] flex flex-wrap gap-[2px]">
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className={`${S} h-[9px] w-[30%]`} />
      ))}
    </div>
  ),
  'community-ugc': (
    <div className="mt-[8px] flex gap-[2px]">
      <span className={`${S} h-[16px] flex-1`} />
      <span className={`${S} h-[16px] flex-1`} />
      <span className={`${S} h-[16px] flex-1`} />
    </div>
  ),
  'shop-by-look': (
    <div className="relative mt-1">
      <span className={`${S} h-[24px]`} />
      <span className="absolute left-2.5 top-1.5 h-[6px] w-[6px] rounded-full border border-ink-muted bg-white" />
    </div>
  ),
  'blog-preview': (
    <>
      <span className={`${S} mt-[5px] h-[14px]`} />
      <span className={`${S} mt-[3px] h-[4px] w-[70%]`} />
    </>
  ),
};

export function BlockThumb({ type }: { type: BlockType }) {
  return (
    <div className="h-9 w-12 shrink-0 overflow-hidden rounded-md border border-sand-200 bg-sand-50 p-1">
      {SHAPES[type] ?? <span className={`${S} mt-[6px] h-[18px]`} />}
    </div>
  );
}
