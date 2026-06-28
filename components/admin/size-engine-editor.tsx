'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { TextField, NumberField, Toggle, BilingualInput, BilingualTextarea } from './form-field';
import { Section } from './section';
import { RepeatableList } from './repeatable-list';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { saveSizeEngineAction, deleteSizeEngineAction } from '@/app/admin/(protected)/catalog/configurator/sizes/actions';
import type {
  AdminSizeEngine,
  SaveSizeEngineInput,
  SizeWidth,
  SizeLength,
  SizeNameRule,
} from '@/lib/server/admin/size-engines';

/**
 * Size Engine editor (Configurator Layer 1). General metadata + a Structure tab
 * editing the dimension config (labels, widths, lengths, name-rules, allowOther)
 * stored as jsonb. Shape mirrors the storefront SizeGroup.
 */

const LIST = '/admin/catalog/configurator/sizes';
const blank: LocalizedText = { he: '', en: '' };

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function parseIntOrZero(s: string): number {
  const n = Number.parseInt(s.trim(), 10);
  return Number.isFinite(n) ? n : 0;
}
function parseNum(s: string): number {
  const n = Number.parseFloat(s.trim());
  return Number.isFinite(n) ? n : 0;
}
function fmtUpdated(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}
function blankDim(): SizeWidth {
  return { cm: 0, priceDelta: 0, default: false };
}
function blankRule(): SizeNameRule {
  return { maxWidthCm: 0, label: { ...blank } };
}

export function SizeEngineEditor({ initial }: { initial?: AdminSizeEngine }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;
  const cfg = initial?.config;

  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [description, setDescription] = useState<LocalizedText>(initial?.description ?? { ...blank });
  const [position, setPosition] = useState(initial?.position != null ? String(initial.position) : '0');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const [widthLabel, setWidthLabel] = useState<LocalizedText>(cfg?.widthLabel ?? { he: 'عرض', en: 'Width' });
  const [lengthLabel, setLengthLabel] = useState<LocalizedText>(cfg?.lengthLabel ?? { he: 'طول', en: 'Length' });
  const [selectedLabel, setSelectedLabel] = useState<LocalizedText>(cfg?.selectedLabel ?? { ...blank });
  const [allowOther, setAllowOther] = useState(cfg?.allowOther ?? false);
  const [widths, setWidths] = useState<SizeWidth[]>(cfg?.widths ?? []);
  const [lengths, setLengths] = useState<SizeLength[]>(cfg?.lengths ?? []);
  const [nameRules, setNameRules] = useState<SizeNameRule[]>(cfg?.nameRules ?? []);

  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const buildPayload = (): SaveSizeEngineInput => ({
    id: initial?.id,
    slug: slug.trim() || slugify(name.en || name.he),
    name,
    description,
    config: { widthLabel, lengthLabel, selectedLabel, widths, lengths, nameRules, allowOther },
    isActive,
    position: parseIntOrZero(position),
  });

  const onSubmit = () => {
    if (!name.he.trim() && !name.en.trim()) {
      toast.error('Size engine name is required (Hebrew or English).');
      return;
    }
    const payload = buildPayload();
    if (!payload.slug) {
      toast.error('Please enter a slug — it couldn’t be generated automatically from the name.');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
      toast.error('Slug must be lowercase letters, numbers and single hyphens.');
      return;
    }
    startSave(async () => {
      const result = await saveSizeEngineAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Size engine saved.' : 'Size engine created.');
        if (!isEdit) router.push(`${LIST}/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this size engine? This cannot be undone.')) return;
    startDelete(async () => {
      const result = await deleteSizeEngineAction(initial.id);
      if (result.ok) {
        toast.success('Size engine deleted.');
        router.push(LIST);
      } else toast.error(result.error);
    });
  };

  const renderDim = (d: SizeWidth | SizeLength, set: (v: SizeWidth) => void) => (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-32">
        <NumberField label="Size (cm)" min={0} step={1} value={String(d.cm)} onChange={(v) => set({ ...d, cm: parseNum(v) })} />
      </div>
      <div className="w-36">
        <NumberField label="Price adj. (₪)" step={1} value={String(d.priceDelta)} onChange={(v) => set({ ...d, priceDelta: parseNum(v) })} />
      </div>
      <div className="pb-2">
        <Toggle label="Default" checked={d.default} onChange={(checked) => set({ ...d, default: checked })} />
      </div>
    </div>
  );

  const generalTab = (
    <Section title="Basics" description="Name this engine (e.g. Bed Size Engine). One engine can be attached to many products.">
      <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Bed Size Engine" />
      <TextField
        label="Slug"
        required
        dir="ltr"
        value={slug}
        onChange={(v) => {
          setSlug(v);
          setSlugTouched(true);
        }}
        placeholder="bed-size-engine"
        hint="Lowercase letters, numbers, hyphens."
      />
      <BilingualTextarea label="Description" value={description} onChange={setDescription} rows={2} />
      <NumberField label="Position" min={0} step={1} value={position} onChange={setPosition} hint="Lower numbers appear first." />
      <Toggle label="Active" description="Inactive engines can't be attached to products." checked={isActive} onChange={setIsActive} />
    </Section>
  );

  const structureTab = (
    <div className="space-y-6">
      <Section title="Labels" description="How the two dimension pickers are labelled on the product page.">
        <BilingualInput label="Width label" value={widthLabel} onChange={setWidthLabel} placeholder="Width" />
        <BilingualInput label="Length label" value={lengthLabel} onChange={setLengthLabel} placeholder="Length" />
        <BilingualInput label="Selected summary label (optional)" value={selectedLabel} onChange={setSelectedLabel} placeholder="Selected size" />
        <Toggle
          label="Allow custom size"
          description='Adds an "Other" option for free numeric entry. Custom sizes are quoted as "price on request".'
          checked={allowOther}
          onChange={setAllowOther}
        />
      </Section>

      <Section title="Widths" description="The width options (cm) and any price adjustment per width.">
        <RepeatableList<SizeWidth>
          items={widths}
          onChange={setWidths}
          newItem={blankDim}
          addLabel="Add width"
          itemLabel={(i) => (widths[i]?.cm ? `${widths[i].cm} cm` : `Width #${i + 1}`)}
          emptyText="No widths yet."
          renderItem={(d, set) => renderDim(d, set)}
        />
      </Section>

      <Section title="Lengths" description="The length options (cm) and any price adjustment per length.">
        <RepeatableList<SizeLength>
          items={lengths}
          onChange={setLengths}
          newItem={blankDim}
          addLabel="Add length"
          itemLabel={(i) => (lengths[i]?.cm ? `${lengths[i].cm} cm` : `Length #${i + 1}`)}
          emptyText="No lengths yet."
          renderItem={(d, set) => renderDim(d, set)}
        />
      </Section>

      <Section title="Name rules (optional)" description='Map a width to a friendly name (e.g. up to 160 cm = "Queen", up to 200 cm = "King"). The first matching rule wins.'>
        <RepeatableList<SizeNameRule>
          items={nameRules}
          onChange={setNameRules}
          newItem={blankRule}
          addLabel="Add rule"
          itemLabel={(i) => (nameRules[i]?.maxWidthCm ? `≤ ${nameRules[i].maxWidthCm} cm` : `Rule #${i + 1}`)}
          emptyText="No name rules."
          renderItem={(r, set) => (
            <div className="space-y-3">
              <div className="w-44">
                <NumberField label="Max width (cm)" min={0} step={1} value={String(r.maxWidthCm)} onChange={(v) => set({ ...r, maxWidthCm: parseNum(v) })} />
              </div>
              <BilingualInput label="Name" value={r.label} onChange={(v) => set({ ...r, label: v })} placeholder="King" />
            </div>
          )}
        />
      </Section>
    </div>
  );

  const tabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'structure', label: 'Structure', content: structureTab },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href={LIST}
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Size engines
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? name.en || name.he || 'Edit size engine' : 'New size engine'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      title="Save"
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create size engine'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete size engine"
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
