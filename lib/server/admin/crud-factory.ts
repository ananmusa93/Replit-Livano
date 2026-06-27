import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { syncEntityUsages, type UsageField } from '@/lib/server/media';

/**
 * Reusable admin CRUD factory (phase1.md "Reusable CRUD" / "Reusable services").
 *
 * Builds a list/get/save/delete data layer for a single-table entity from a small
 * config, so simple catalog entities (categories, collections, …) don't each
 * re-implement the same Supabase plumbing. Products keep a bespoke save (child
 * tables), but reuse {@link cleanRow} — the ONE column-mapper — so the safety
 * rule below is shared everywhere.
 *
 * Every function runs through the service-role client (RLS bypass). WHO may call
 * them is gated by capability in the Server Action / route, never here.
 *
 * THE COLUMN-MAPPER SAFETY RULE ({@link cleanRow}):
 *   A `jsonb NOT NULL DEFAULT '{}'` column (alt, seo, name, …) is violated by an
 *   explicit `null` in an INSERT — the default only applies when the key is
 *   ABSENT. So we OMIT any key whose value is null/undefined for such columns,
 *   letting the DB default fill it. This is the single fix for the "alt" bug
 *   class — declare those columns in `defaultedColumns` and never think about it
 *   again.
 */

/** Values we ever write to a column. */
export type DbValue = string | number | boolean | null | Record<string, unknown> | unknown[];

/** A mapped DB row before cleaning: `undefined` means "omit this column". */
export type DbRowDraft = Record<string, DbValue | undefined>;

/**
 * Normalize a mapped row for insert/update:
 *  - drop every `undefined` key (never send undefined to PostgREST);
 *  - drop `null` keys listed in `defaultedColumns` (NOT NULL DEFAULT columns →
 *    let the DB default apply instead of violating the constraint).
 * All other values (including intentional `null` on nullable columns) pass through.
 */
export function cleanRow(draft: DbRowDraft, defaultedColumns: string[] = []): Record<string, DbValue> {
  const defaulted = new Set(defaultedColumns);
  const out: Record<string, DbValue> = {};
  for (const [key, value] of Object.entries(draft)) {
    if (value === undefined) continue;
    if (value === null && defaulted.has(key)) continue;
    out[key] = value;
  }
  return out;
}

type Admin = ReturnType<typeof getSupabaseAdmin>;

export interface ListParams {
  q?: string;
  status?: string;
  limit?: number;
}

export interface CrudConfig<TRow, TSaveInput extends { id?: string }> {
  /** Postgres table name. */
  table: string;
  /** `entity_table` key in the media usage registry (defaults to `table`). */
  usageTable?: string;
  /** Columns selected by `list` (defaults to '*'). `get` always selects '*'. */
  listColumns?: string;
  /** Default ordering for `list` (defaults to updated_at desc when present). */
  order?: { column: string; ascending?: boolean };
  /** Hard cap on `list` rows (defaults to 300). */
  limit?: number;
  /** Columns matched by the `q` search param via ilike, e.g. ['name->>he','slug']. */
  searchColumns?: string[];
  /** Column the `status` filter targets (enables status filtering when set). */
  statusColumn?: string;
  /** NOT NULL DEFAULT columns — see {@link cleanRow}. */
  defaultedColumns?: string[];
  /** Author-tracking columns to stamp on write, if the table has them. */
  authorColumns?: { created?: string; updated?: string };
  /** Map a DB row → the app shape. */
  fromRow: (row: Record<string, any>) => TRow;
  /** Map a save input → a DB row draft (snake_case keys; `undefined` = omit). */
  toRow: (input: TSaveInput) => DbRowDraft;
  /** Media-usage fields to reconcile after save (the "where used" registry). */
  mediaUsages?: (input: TSaveInput) => UsageField[];
  /** Persist child relations after the base row is written (e.g. join tables). */
  afterSave?: (ctx: { admin: Admin; id: string; input: TSaveInput }) => Promise<void>;
  /** Cleanup before the row is deleted (child rows usually cascade via FK). */
  beforeDelete?: (ctx: { admin: Admin; id: string }) => Promise<void>;
  /** Turn a Postgres error into an author-friendly message (optional override). */
  friendlyError?: (error: { code?: string; message?: string }) => string | undefined;
}

/** Default Postgres-error → message mapping (unique / check violations). */
function defaultFriendlyError(error: { code?: string; message?: string } | null): string {
  if (!error) return 'Could not save the record.';
  if (error.code === '23505') return 'A record with one of these unique values already exists.';
  if (error.code === '23514') return 'A value failed a database constraint.';
  if (error.code === '23503') return 'A linked record is missing or was removed.';
  return error.message || 'Could not save the record.';
}

/**
 * Strip characters that would break a PostgREST `or=` filter string, plus the
 * `%`/`_` LIKE wildcards so a user's literal text isn't treated as a wildcard.
 */
function sanitizeSearch(q: string): string {
  return q.replace(/[%_,()*"]/g, ' ').trim();
}

export interface Crud<TRow, TSaveInput extends { id?: string }> {
  list: (params?: ListParams) => Promise<TRow[]>;
  getById: (id: string) => Promise<TRow | null>;
  save: (input: TSaveInput, actorId?: string) => Promise<{ id: string }>;
  remove: (id: string) => Promise<void>;
}

/** Build a list/get/save/delete data layer for a single-table entity. */
export function createCrud<TRow, TSaveInput extends { id?: string }>(
  config: CrudConfig<TRow, TSaveInput>,
): Crud<TRow, TSaveInput> {
  const usageTable = config.usageTable ?? config.table;
  const friendly = (e: { code?: string; message?: string } | null) =>
    (config.friendlyError && e ? config.friendlyError(e) : undefined) ?? defaultFriendlyError(e);

  async function list(params: ListParams = {}): Promise<TRow[]> {
    const admin = getSupabaseAdmin();
    let query = admin.from(config.table).select(config.listColumns ?? '*');

    if (config.order) {
      query = query.order(config.order.column, { ascending: config.order.ascending ?? false });
    }
    query = query.limit(params.limit ?? config.limit ?? 300);

    const q = params.q ? sanitizeSearch(params.q) : '';
    if (q && config.searchColumns?.length) {
      query = query.or(config.searchColumns.map((c) => `${c}.ilike.%${q}%`).join(','));
    }
    if (params.status && config.statusColumn) {
      query = query.eq(config.statusColumn, params.status);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return (data as Record<string, any>[]).map(config.fromRow);
  }

  async function getById(id: string): Promise<TRow | null> {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.from(config.table).select('*').eq('id', id).maybeSingle();
    if (error || !data) return null;
    return config.fromRow(data as Record<string, any>);
  }

  async function save(input: TSaveInput, actorId?: string): Promise<{ id: string }> {
    const admin = getSupabaseAdmin();
    const base = cleanRow(config.toRow(input), config.defaultedColumns);

    let id = input.id;
    if (id) {
      const row = { ...base };
      if (config.authorColumns?.updated) row[config.authorColumns.updated] = actorId ?? null;
      const { error } = await admin.from(config.table).update(row).eq('id', id);
      if (error) throw new Error(friendly(error));
    } else {
      const row = { ...base };
      if (config.authorColumns?.created) row[config.authorColumns.created] = actorId ?? null;
      if (config.authorColumns?.updated) row[config.authorColumns.updated] = actorId ?? null;
      const { data, error } = await admin.from(config.table).insert(row).select('id').single();
      if (error || !data) throw new Error(friendly(error));
      id = (data as { id: string }).id;
    }

    if (config.afterSave) await config.afterSave({ admin, id, input });
    if (config.mediaUsages) await syncEntityUsages(usageTable, id, config.mediaUsages(input));

    return { id };
  }

  async function remove(id: string): Promise<void> {
    const admin = getSupabaseAdmin();
    // media_usages is loose-coupled by value (no FK), so clear it explicitly.
    await admin.from('media_usages').delete().eq('entity_table', usageTable).eq('entity_id', id);
    if (config.beforeDelete) await config.beforeDelete({ admin, id });
    const { error } = await admin.from(config.table).delete().eq('id', id);
    if (error) throw new Error(error.message || 'Could not delete the record.');
  }

  return { list, getById, save, remove };
}
