import Link from 'next/link';
import { Check, ChevronDown } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { getTranslationCoverage } from '@/lib/server/admin/translations';

// Auth-gated + always fresh.
export const dynamic = 'force-dynamic';

function pct(complete: number, total: number): number {
  return total === 0 ? 100 : Math.round((complete / total) * 100);
}

export default async function TranslationsPage() {
  await requireCapability('translations.manage');
  const coverage = await getTranslationCoverage();

  const grandTotal = coverage.reduce((s, t) => s + t.total, 0);
  const grandComplete = coverage.reduce((s, t) => s + t.complete, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Translations</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Hebrew / English content coverage — {grandComplete}/{grandTotal} items fully translated ({pct(grandComplete, grandTotal)}%).
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {coverage.map((t) => {
          const p = pct(t.complete, t.total);
          const done = t.items.length === 0;
          return (
            <section key={t.key} className="rounded-2xl border border-sand-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-ink">{t.label}</h2>
                <span
                  className={
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ' +
                    (done ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')
                  }
                >
                  {done && <Check size={12} />} {p}%
                </span>
              </div>

              {/* Coverage bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand-200">
                <div
                  className={'h-full rounded-full ' + (done ? 'bg-emerald-500' : 'bg-clay')}
                  style={{ width: `${p}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
                <span>{t.total} total</span>
                <span>{t.complete} complete</span>
                <span className={t.missingHe ? 'text-amber-700' : ''}>{t.missingHe} missing Hebrew</span>
                <span className={t.missingEn ? 'text-amber-700' : ''}>{t.missingEn} missing English</span>
              </div>

              {t.items.length > 0 && (
                <details className="group mt-3 border-t border-sand-100 pt-3">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-ink hover:text-clay">
                    <ChevronDown size={15} className="transition-transform group-open:rotate-180" />
                    {t.items.length} incomplete {t.items.length === 1 ? 'item' : 'items'}
                  </summary>
                  <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto pe-1">
                    {t.items.map((it) => (
                      <li key={it.id}>
                        <Link
                          href={it.editHref}
                          className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-sand-100"
                        >
                          <span className="truncate text-ink">{it.label}</span>
                          <span className="flex shrink-0 items-center gap-1">
                            {it.missingHe && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">HE</span>}
                            {it.missingEn && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">EN</span>}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
