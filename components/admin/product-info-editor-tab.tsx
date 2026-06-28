'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { pick } from '@/lib/utils';
import { normalizeInfoTabs, type ProductInfoTab } from '@/lib/config/product-info-tabs';
import type { InfoTemplateOption } from '@/lib/server/admin/info-templates';
import { Section } from './section';
import { labelCls, inputCls } from './form-field';
import { InfoTabsEditor } from './info-tabs-editor';

/**
 * Product editor "Information" tab (Product Information Engine). Authors the
 * per-product tabs via the shared InfoTabsEditor, with an "Apply template" picker
 * that COPIES a template's tabs in (the product then overrides freely — the
 * template is never affected). Section show/hide lives on the Configurator tab.
 */

export function ProductInfoEditorTab({
  value,
  onChange,
  templates,
}: {
  value: ProductInfoTab[];
  onChange: (tabs: ProductInfoTab[]) => void;
  templates: InfoTemplateOption[];
}) {
  const [templateId, setTemplateId] = useState('');

  const apply = () => {
    const t = templates.find((x) => x.id === templateId);
    if (!t) {
      toast.error('Choose a template first.');
      return;
    }
    if (value.length && !window.confirm('Replace the current tabs with this template? Your current tabs will be overwritten.')) {
      return;
    }
    onChange(normalizeInfoTabs(t.tabs)); // a fresh deep copy — the template is untouched
    toast.success('Template applied. Edit freely — the template is not affected.');
  };

  return (
    <Section
      title="Product Information"
      description="The information tabs shown below the configurator (description, dimensions, care, …). Enable, reorder and author each tab. Use the Configurator tab to show or hide the whole section."
    >
      {templates.length > 0 && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-sand-200 bg-sand-50/40 p-3">
          <label className="block min-w-[220px] flex-1">
            <span className={labelCls}>Apply a template</span>
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={inputCls}>
              <option value="">— choose a template —</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {pick(t.name, 'en') || pick(t.name, 'he')}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={apply}
            className="rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            Apply template
          </button>
        </div>
      )}

      <InfoTabsEditor value={value} onChange={onChange} />
    </Section>
  );
}
