'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { TextField, NumberField, SelectField, Toggle, BilingualInput, BilingualTextarea } from './form-field';
import { Section } from './section';
import { MediaField } from './media-field';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { saveAddonAction, deleteAddonAction } from '@/app/admin/(protected)/catalog/configurator/addons/actions';
import type { AdminAddon, SaveAddonInput, AddonPriceType } from '@/lib/server/admin/addons';

/**
 * Add-on editor (Configurator Layer 1). One reusable accessory. Shape mirrors the
 * storefront AddonItem (+ price_type / product_types). The picker flag + its
 * labels drive the "choose a variant" modal on the product page (e.g. Mattress).
 */

const LIST = '/admin/catalog/configurator/addons';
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

const PRICE_TYPE_OPTIONS = [
  { value: 'fixed', label: 'Fixed (one-off)' },
  { value: 'per_unit', label: 'Per unit' },
  { value: 'percentage', label: 'Percentage' },
];
const ICON_OPTIONS = [
  { value: '', label: '— none —' },
  { value: 'package', label: 'Package' },
  { value: 'bed', label: 'Bed' },
  { value: 'sparkles', label: 'Sparkles' },
];

export function AddonEditor({ initial }: { initial?: AdminAddon }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [description, setDescription] = useState<LocalizedText>(initial?.description ?? { ...blank });
  const [category, setCategory] = useState<LocalizedText>(initial?.category ?? { ...blank });
  const [price, setPrice] = useState(initial?.price != null ? String(initial.price) : '0');
  const [priceType, setPriceType] = useState<AddonPriceType>(initial?.priceType ?? 'fixed');
  const [productTypes, setProductTypes] = useState((initial?.productTypes ?? []).join(', '));
  const [imagePath, setImagePath] = useState(initial?.imagePath ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? '');
  const [picker, setPicker] = useState(initial?.picker ?? false);
  const [addLabel, setAddLabel] = useState<LocalizedText>(initial?.addLabel ?? { ...blank });
  const [changeLabel, setChangeLabel] = useState<LocalizedText>(initial?.changeLabel ?? { ...blank });
  const [position, setPosition] = useState(initial?.position != null ? String(initial.position) : '0');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);

  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const buildPayload = (): SaveAddonInput => ({
    id: initial?.id,
    slug: slug.trim() || slugify(name.en || name.he),
    name,
    description,
    category,
    price: parseNum(price),
    priceType,
    productTypes: productTypes.split(',').map((s) => s.trim()).filter(Boolean),
    imagePath,
    icon,
    picker,
    addLabel,
    changeLabel,
    isActive,
    position: parseIntOrZero(position),
  });

  const onSubmit = () => {
    if (!name.he.trim() && !name.en.trim()) {
      toast.error('Add-on name is required (Hebrew or English).');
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
      const result = await saveAddonAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Add-on saved.' : 'Add-on created.');
        if (!isEdit) router.push(`${LIST}/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this add-on? This cannot be undone.')) return;
    startDelete(async () => {
      const result = await deleteAddonAction(initial.id);
      if (result.ok) {
        toast.success('Add-on deleted.');
        router.push(LIST);
      } else toast.error(result.error);
    });
  };

  const generalTab = (
    <Section title="Basics" description="The accessory shown as a yes/no add-on on the product page.">
      <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Storage Box" />
      <TextField
        label="Slug"
        required
        dir="ltr"
        value={slug}
        onChange={(v) => {
          setSlug(v);
          setSlugTouched(true);
        }}
        placeholder="storage-box"
        hint="Lowercase letters, numbers, hyphens."
      />
      <BilingualTextarea label="Description" value={description} onChange={setDescription} rows={2} />
      <BilingualInput label="Category (optional)" value={category} onChange={setCategory} placeholder="Storage" />
      <MediaField label="Image (optional)" value={imagePath} onChange={setImagePath} />
      <SelectField label="Icon" value={icon} onChange={setIcon} options={ICON_OPTIONS} hint="Used when no image is set." />
      <NumberField label="Position" min={0} step={1} value={position} onChange={setPosition} hint="Lower numbers appear first." />
      <Toggle label="Active" description="Inactive add-ons can't be attached to products." checked={isActive} onChange={setIsActive} />
    </Section>
  );

  const pricingTab = (
    <Section title="Pricing & behaviour" description="Price added when the customer turns this add-on on.">
      <NumberField label="Price (₪)" min={0} step={1} value={price} onChange={setPrice} />
      <SelectField label="Price type" value={priceType} onChange={(v) => setPriceType(v as AddonPriceType)} options={PRICE_TYPE_OPTIONS} />
      <TextField
        label="Product types (optional)"
        dir="ltr"
        value={productTypes}
        onChange={setProductTypes}
        placeholder="bed, sofa"
        hint="Comma-separated advisory tags for where this add-on fits."
      />
      <Toggle
        label="Has a chooser (picker)"
        description="Opens a modal so the customer picks a variant (e.g. a specific mattress) instead of a plain yes/no."
        checked={picker}
        onChange={setPicker}
      />
      {picker && (
        <>
          <BilingualInput label="Add button label" value={addLabel} onChange={setAddLabel} placeholder="Choose a mattress" />
          <BilingualInput label="Change button label" value={changeLabel} onChange={setChangeLabel} placeholder="Change mattress" />
        </>
      )}
    </Section>
  );

  const tabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'pricing', label: 'Pricing', content: pricingTab },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href={LIST}
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Add-ons
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? name.en || name.he || 'Edit add-on' : 'New add-on'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      title="Save"
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create add-on'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete add-on"
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
