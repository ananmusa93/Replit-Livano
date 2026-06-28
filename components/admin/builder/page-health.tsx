import { HeartPulse, CircleCheck, AlertTriangle } from 'lucide-react';
import type { Block } from '@/lib/blocks/types';
import { getBlockDef } from '@/lib/blocks/registry';

/**
 * Page health summary (the "one glance" panel). Aggregates block validation + counts so
 * the editor knows what's incomplete before publishing. Pure derivation from the blocks.
 */

const IMAGE_KEYS = ['image', 'desktopImage', 'mobileImage'];

export interface HealthStat {
  total: number;
  active: number;
  hidden: number;
  attention: number;
  missingImages: number;
}

export function computeHealth(blocks: Block[]): HealthStat {
  let active = 0;
  let attention = 0;
  let missingImages = 0;
  for (const b of blocks) {
    if (b.enabled) active += 1;
    const def = getBlockDef(b.type);
    if (b.enabled && def?.validate) {
      const issues = def.validate(b.settings || {});
      if (issues.length) attention += 1;
      if (issues.some((i) => /image/i.test(i))) missingImages += 1;
    }
    void IMAGE_KEYS;
  }
  return { total: blocks.length, active, hidden: blocks.length - active, attention, missingImages };
}

function Row({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-muted">{label}</span>
      <span className={`font-medium ${warn ? 'text-amber-600' : 'text-ink'}`}>{value}</span>
    </div>
  );
}

export function PageHealth({ blocks }: { blocks: Block[] }) {
  const h = computeHealth(blocks);
  const ready = h.attention === 0;
  return (
    <div className="rounded-xl border border-sand-200 bg-white p-3.5">
      <div className="mb-2.5 flex items-center gap-1.5 text-sm font-medium text-ink">
        <HeartPulse size={15} /> Page health
      </div>
      <div className="flex flex-col gap-1.5 text-xs">
        <Row label="Blocks" value={h.total} />
        <Row label="Active" value={h.active} />
        <Row label="Hidden" value={h.hidden} />
        <Row label="Needs attention" value={h.attention} warn={h.attention > 0} />
        <Row label="Missing images" value={h.missingImages} warn={h.missingImages > 0} />
      </div>
      <div
        className={`mt-2.5 flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
          ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
        }`}
      >
        {ready ? (
          <>
            <CircleCheck size={13} /> Ready to publish
          </>
        ) : (
          <>
            <AlertTriangle size={13} /> {h.attention} to review
          </>
        )}
      </div>
    </div>
  );
}
