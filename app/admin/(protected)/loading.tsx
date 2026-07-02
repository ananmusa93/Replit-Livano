/**
 * Instant Suspense fallback for EVERY admin page (route-group level — one file
 * covers all nested /admin routes that don't define their own loading.tsx).
 *
 * It renders the moment you navigate, while the page's server work (auth guard +
 * data queries) runs — so the admin never freezes on the previous screen. This is
 * a pure perceived-performance change: no data fetch, no auth change, no caching
 * change. The dark sidebar (in the layout) stays put; only the content area shows
 * this skeleton until the real page streams in.
 */
export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden="true">
      {/* Page title */}
      <div className="space-y-2">
        <div className="h-7 w-52 rounded bg-sand-200" />
        <div className="h-4 w-36 rounded bg-sand-100" />
      </div>

      {/* Toolbar (search + action) */}
      <div className="flex items-center gap-3">
        <div className="h-10 flex-1 rounded-lg bg-sand-100" />
        <div className="h-10 w-28 rounded-lg bg-sand-200" />
      </div>

      {/* Table / list card */}
      <div className="rounded-2xl border border-sand-200 bg-white p-4">
        <div className="mb-4 h-4 w-full max-w-md rounded bg-sand-100" />
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-10 w-10 shrink-0 rounded-lg bg-sand-100" />
              <div className="h-4 flex-1 rounded bg-sand-100" />
              <div className="hidden h-4 w-24 rounded bg-sand-100 sm:block" />
              <div className="h-4 w-16 rounded bg-sand-100" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Loading…</span>
    </div>
  );
}
