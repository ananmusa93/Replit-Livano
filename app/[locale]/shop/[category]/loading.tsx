export default function CategoryLoading() {
  return (
    <>
      {/* Hero skeleton */}
      <div className="h-52 md:h-72 animate-pulse bg-sand-200" />

      <div className="mx-auto max-w-screen-xl px-4 py-8">
        {/* Toolbar skeleton */}
        <div className="h-10 w-full rounded-full bg-sand-200 animate-pulse mb-6" />

        <div className="flex gap-8">
          {/* Sidebar skeleton */}
          <div className="hidden lg:flex lg:flex-col gap-4 w-52 shrink-0">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-sand-200 animate-pulse" />
            ))}
          </div>

          {/* Grid skeleton */}
          <div className="flex-1 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden border border-sand-200 animate-pulse">
                <div className="aspect-square bg-sand-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-sand-200 rounded w-3/4 mx-auto" />
                  <div className="h-3 bg-sand-200 rounded w-1/2 mx-auto" />
                  <div className="h-8 bg-sand-200 rounded-full mt-3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
