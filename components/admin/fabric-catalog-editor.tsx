'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { TextField, NumberField, SelectField, Toggle, BilingualInput, BilingualTextarea, labelCls } from './form-field';
import { Section } from './section';
import { MediaField } from './media-field';
import { RepeatableList } from './repeatable-list';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { saveFabricCatalogAction, deleteFabricCatalogAction } from '@/app/admin/(protected)/catalog/configurator/fabrics/actions';
import type { AdminFabricCatalog, AdminFabricColor, SaveFabricCatalogInput } from '@/lib/server/admin/fabric-catalogs';

/**
 * Fabric Catalog editor (Configurator Layer 1). General metadata + a repeatable
 * Colours editor (the FabricColor[] stored as jsonb on the catalog). Shape mirrors
 * the storefront FabricCatalog/FabricColor so the Phase-2 loader hydrates it verbatim.
 */

const LIST = '/admin/catalog/configurator/fabrics';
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
function newId(): string {
  const c = globalThis.crypto;
  return c?.randomUUID ? c.randomUUID() : `c-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
function blankColor(): AdminFabricColor {
  return { id: newId(), code: '', name: { ...blank }, hex: '#cccccc', status: 'available', priceDelta: 0, isDefault: false };
}

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'out_of_stock', label: 'Out of stock' },
];

export function FabricCatalogEditor({ initial }: { initial?: AdminFabricCatalog }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [description, setDescription] = useState<LocalizedText>(initial?.description ?? { ...blank });
  const [fullImage, setFullImage] = useState(initial?.fullImage ?? '');
  const [position, setPosition] = useState(initial?.position != null ? String(initial.position) : '0');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [colors, setColors] = useState<AdminFabricColor[]>(initial?.colors ?? []);

  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const buildPayload = (): SaveFabricCatalogInput => ({
    id: initial?.id,
    slug: slug.trim() || slugify(name.en || name.he),
    name,
    description,
    fullImage,
    colors,
    isActive,
    position: parseIntOrZero(position),
  });

  const onSubmit = () => {
    if (!name.he.trim() && !name.en.trim()) {
      toast.error('Catalog name is required (Hebrew or English).');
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
    if (colors.some((c) => !c.code.trim())) {
      toast.error('Every colour needs a code (e.g. 01, BEIGE).');
      return;
    }
    startSave(async () => {
      const result = await saveFabricCatalogAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Catalog saved.' : 'Catalog created.');
        if (!isEdit) router.push(`${LIST}/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this fabric catalog? This cannot be undone.')) return;
    startDelete(async () => {
      const result = await deleteFabricCatalogAction(initial.id);
      if (result.ok) {
        toast.success('Catalog deleted.');
        router.push(LIST);
      } else toast.error(result.error);
    });
  };

  const generalTab = (
    <Section title="Basics" description="Name, slug, description and ordering. Shown as a fabric collection on the product page.">
      <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Royal Velvet" />
      <TextField
        label="Slug"
        required
        dir="ltr"
        value={slug}
        onChange={(v) => {
          setSlug(v);
          setSlugTouched(true);
        }}
        placeholder="royal-velvet"
        hint="Lowercase letters, numbers, hyphens."
      />
      <BilingualTextarea label="Description" value={description} onChange={setDescription} rows={2} placeholder="A short note about this fabric family." />
      <MediaField label="Catalog image (optional)" value={fullImage} onChange={setFullImage} />
      <NumberField label="Position" min={0} step={1} value={position} onChange={setPosition} hint="Lower numbers appear first." />
      <Toggle label="Active" description="Inactive catalogs can't be attached to products." checked={isActive} onChange={setIsActive} />
    </Section>
  );

  const colorsTab = (
    <Section title="Colours" description="Each colour the customer can pick. Mark one as the default; set a price adjustment if a colour costs more.">
      <RepeatableList<AdminFabricColor>
        items={colors}
        onChange={setColors}
        newItem={blankColor}
        addLabel="Add colour"
        itemLabel={(i) => colors[i]?.code?.trim() || `Colour #${i + 1}`}
        emptyText="No colours yet — add the shades this catalog offers."
        renderItem={(c, set) => (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <label className="block">
                <span className={labelCls}>Swatch</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : '#cccccc'}
                  onChange={(e) => set({ ...c, hex: e.target.value })}
                  className="h-10 w-14 cursor-pointer rounded-lg border border-sand-300 bg-white p-1"
                  aria-label="Swatch colour"
                />
              </label>
              <div className="w-28">
                <TextField label="Hex" dir="ltr" value={c.hex} onChange={(v) => set({ ...c, hex: v })} placeholder="#C9B79C" />
              </div>
              <div className="w-28">
                <TextField label="Code" dir="ltr" value={c.code} onChange={(v) => set({ ...c, code: v })} placeholder="05" />
              </div>
              <div className="w-36">
                <NumberField label="Price adj. (₪)" step={1} value={String(c.priceDelta)} onChange={(v) => set({ ...c, priceDelta: parseNum(v) })} />
              </div>
              <div className="w-40">
                <SelectField label="Stock" value={c.status} onChange={(v) => set({ ...c, status: v === 'out_of_stock' ? 'out_of_stock' : 'available' })} options={STATUS_OPTIONS} />
              </div>
            </div>
            <BilingualInput label="Colour name" value={c.name} onChange={(v) => set({ ...c, name: v })} placeholder="Beige" />
            <Toggle
              label="Default colour"
              description="Pre-selected when the customer opens this catalog."
              checked={c.isDefault}
              onChange={(checked) => set({ ...c, isDefault: checked })}
            />
          </div>
        )}
      />
    </Section>
  );

  const tabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'colors', label: 'Colours', content: colorsTab, badge: colors.length || undefined },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href={LIST}
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Fabric catalogs
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? name.en || name.he || 'Edit catalog' : 'New fabric catalog'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      title="Save"
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create catalog'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete catalog"
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
