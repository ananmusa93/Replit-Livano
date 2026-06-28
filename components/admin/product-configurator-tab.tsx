'use client';

import type { LocalizedText } from '@/lib/utils';
import type { ConfiguratorConfig } from '@/lib/configurator/registry';
import type { ConfiguratorOptions } from '@/lib/server/admin/products';
import { Section } from './section';
import { SelectField, Toggle } from './form-field';
import { RelationMultiSelect } from './relation-multi-select';

/**
 * Per-product Configurator tab (Phase 3) — the Layer-2 authoring surface from the
 * scope doc: the product decides WHICH sections appear and WHICH global-library
 * options are allowed. Presentational + controlled (value/onChange); the editor
 * co-saves it as `products.configurator`.
 *
 * Master toggle OFF → the product uses the DEFAULT configurator template (the
 * storefront loader's seed fallback); ON → only the enabled sections, with the
 * picked size engine + the checked fabric catalogs / add-ons, render on the PDP.
 */

/** A fresh "customize" config — all sections on, nothing picked yet. */
export function defaultConfiguratorConfig(): ConfiguratorConfig {
  return {
    size: { enabled: true, engineId: null },
    fabric: { enabled: true, catalogIds: [] },
    addons: { enabled: true, addonIds: [] },
    notes: { enabled: true },
    details: { enabled: true },
  };
}

/** Merge a stored config over the defaults so every section key is present. */
export function normalizeConfiguratorConfig(v: ConfiguratorConfig | null | undefined): ConfiguratorConfig {
  const d = defaultConfiguratorConfig();
  if (!v) return d;
  return {
    size: { enabled: !!v.size?.enabled, engineId: v.size?.engineId ?? null },
    fabric: { enabled: !!v.fabric?.enabled, catalogIds: v.fabric?.catalogIds ?? [] },
    addons: { enabled: !!v.addons?.enabled, addonIds: v.addons?.addonIds ?? [] },
    notes: { enabled: !!v.notes?.enabled },
    details: { enabled: !!v.details?.enabled },
  };
}

function toOptions(list: { id: string; name: LocalizedText }[]) {
  return list.map((o) => ({ id: o.id, name: o.name }));
}

export function ProductConfiguratorTab({
  enabled,
  onEnabledChange,
  value,
  onChange,
  options,
}: {
  enabled: boolean;
  onEnabledChange: (on: boolean) => void;
  value: ConfiguratorConfig;
  onChange: (v: ConfiguratorConfig) => void;
  options: ConfiguratorOptions;
}) {
  const v = normalizeConfiguratorConfig(value);

  const engineSelectOptions = [
    { value: '', label: '— choose a size engine —' },
    ...options.sizeEngines.map((e) => ({ value: e.id, label: e.name.en || e.name.he || e.id })),
  ];

  return (
    <Section
      title="Configurator"
      description="Choose which customization sections appear on this product and which library options customers can pick. The storefront renders only what you enable here."
    >
      <Toggle
        label="Customize this product's configurator"
        description="Off: this product uses the default configurator template. On: pick exactly which sections and options appear."
        checked={enabled}
        onChange={onEnabledChange}
      />

      {!enabled ? (
        <p className="rounded-lg border border-dashed border-sand-300 bg-sand-50/40 px-4 py-3 text-sm text-ink-muted">
          This product uses the default configurator template. Turn on “Customize” to control its sections and options.
        </p>
      ) : (
        <div className="space-y-5">
          {/* Size */}
          <div className="rounded-lg border border-sand-200 bg-white p-4">
            <Toggle
              label="Size section"
              description="Let the customer choose dimensions, using a reusable size engine."
              checked={v.size!.enabled}
              onChange={(on) => onChange({ ...v, size: { ...v.size!, enabled: on } })}
            />
            {v.size!.enabled && (
              <div className="mt-3">
                <SelectField
                  label="Size engine"
                  value={v.size!.engineId ?? ''}
                  onChange={(id) => onChange({ ...v, size: { ...v.size!, engineId: id || null } })}
                  options={engineSelectOptions}
                  hint={
                    options.sizeEngines.length
                      ? 'Manage engines under Configurator → Size Engines.'
                      : 'No size engines yet — create one under Configurator → Size Engines.'
                  }
                />
              </div>
            )}
          </div>

          {/* Fabric */}
          <div className="rounded-lg border border-sand-200 bg-white p-4">
            <Toggle
              label="Fabric & Color section"
              description="Let the customer choose a fabric catalog and colour."
              checked={v.fabric!.enabled}
              onChange={(on) => onChange({ ...v, fabric: { ...v.fabric!, enabled: on } })}
            />
            {v.fabric!.enabled && (
              <div className="mt-3">
                <RelationMultiSelect
                  label="Allowed fabric catalogs"
                  options={toOptions(options.fabricCatalogs)}
                  selectedIds={v.fabric!.catalogIds ?? []}
                  onChange={(ids) => onChange({ ...v, fabric: { ...v.fabric!, catalogIds: ids } })}
                  searchPlaceholder="Search fabric catalogs…"
                  emptyHint="No fabric catalogs yet — create them under Configurator → Fabric Catalogs."
                />
              </div>
            )}
          </div>

          {/* Add-ons */}
          <div className="rounded-lg border border-sand-200 bg-white p-4">
            <Toggle
              label="Add-ons section"
              description="Offer optional accessories (storage, mattress, …)."
              checked={v.addons!.enabled}
              onChange={(on) => onChange({ ...v, addons: { ...v.addons!, enabled: on } })}
            />
            {v.addons!.enabled && (
              <div className="mt-3">
                <RelationMultiSelect
                  label="Allowed add-ons"
                  options={toOptions(options.addons)}
                  selectedIds={v.addons!.addonIds ?? []}
                  onChange={(ids) => onChange({ ...v, addons: { ...v.addons!, addonIds: ids } })}
                  searchPlaceholder="Search add-ons…"
                  emptyHint="No add-ons yet — create them under Configurator → Add-ons."
                />
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="rounded-lg border border-sand-200 bg-white p-4">
            <Toggle
              label="Customer notes section"
              description="Show a free-text box for special requests."
              checked={v.notes!.enabled}
              onChange={(on) => onChange({ ...v, notes: { enabled: on } })}
            />
          </div>

          {/* Details */}
          <div className="rounded-lg border border-sand-200 bg-white p-4">
            <Toggle
              label="Product details tabs"
              description="Show the information tabs (description, dimensions, care, …) below the configurator. Per-tab content authoring lands in a later step."
              checked={v.details!.enabled}
              onChange={(on) => onChange({ ...v, details: { enabled: on } })}
            />
          </div>
        </div>
      )}
    </Section>
  );
}
