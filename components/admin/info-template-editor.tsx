'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import type { ProductInfoTab } from '@/lib/config/product-info-tabs';
import { TextField, NumberField, Toggle, BilingualInput, BilingualTextarea } from './form-field';
import { Section } from './section';
import { InfoTabsEditor } from './info-tabs-editor';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { saveInfoTemplateAction, deleteInfoTemplateAction } from '@/app/admin/(protected)/catalog/configurator/info-templates/actions';
import type { AdminInfoTemplate, SaveInfoTemplateInput } from '@/lib/server/admin/info-templates';

/**
 * Product Information Template editor (Configurator Layer 1). General metadata +
 * the shared InfoTabsEditor for the template's default tabs. Applying a template to
 * a product copies these tabs in (the product overrides independently).
 */

const LIST = '/admin/catalog/configurator/info-templates';
const blank: LocalizedText = { he: '', en: '' };

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function parseIntOrZero(s: string): number {
  const n = Number.parseInt(s.trim(), 10);
  return Number.isFinite(n) ? n : 0;
}
function fmtUpdated(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

export function InfoTemplateEditor({ initial }: { initial?: AdminInfoTemplate }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [description, setDescription] = useState<LocalizedText>(initial?.description ?? { ...blank });
  const [position, setPosition] = useState(initial?.position != null ? String(initial.position) : '0');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [tabs, setTabs] = useState<ProductInfoTab[]>(initial?.tabs ?? []);

  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const buildPayload = (): SaveInfoTemplateInput => ({
    id: initial?.id,
    slug: slug.trim() || slugify(name.en || name.he),
    name,
    description,
    tabs,
    isActive,
    position: parseIntOrZero(position),
  });

  const onSubmit = () => {
    if (!name.he.trim() && !name.en.trim()) {
      toast.error('Template name is required (Hebrew or English).');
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
      const result = await saveInfoTemplateAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Template saved.' : 'Template created.');
        if (!isEdit) router.push(`${LIST}/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this template? This cannot be undone.')) return;
    startDelete(async () => {
      const result = await deleteInfoTemplateAction(initial.id);
      if (result.ok) {
        toast.success('Template deleted.');
        router.push(LIST);
      } else toast.error(result.error);
    });
  };

  const generalTab = (
    <Section title="Basics" description="Name this template (e.g. Bed Template). Apply it to a product to copy these tabs in.">
      <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Bed Template" />
      <TextField
        label="Slug"
        required
        dir="ltr"
        value={slug}
        onChange={(v) => {
          setSlug(v);
          setSlugTouched(true);
        }}
        placeholder="bed-template"
        hint="Lowercase letters, numbers, hyphens."
      />
      <BilingualTextarea label="Description" value={description} onChange={setDescription} rows={2} />
      <NumberField label="Position" min={0} step={1} value={position} onChange={setPosition} hint="Lower numbers appear first." />
      <Toggle label="Active" description="Inactive templates can't be applied to products." checked={isActive} onChange={setIsActive} />
    </Section>
  );

  const tabsTab = (
    <Section title="Default tabs" description="The information tabs this template provides. Each product that applies it gets a copy it can edit freely.">
      <InfoTabsEditor value={tabs} onChange={setTabs} />
    </Section>
  );

  const editorTabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'tabs', label: 'Tabs', content: tabsTab, badge: tabs.length || undefined },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href={LIST}
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Templates
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? name.en || name.he || 'Edit template' : 'New template'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      title="Save"
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create template'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete template"
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={editorTabs} header={header} aside={aside} />;
}
