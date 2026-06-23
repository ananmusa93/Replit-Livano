export default function Loading() {
  return (
    <div className="min-h-screen bg-sand-50 pb-16">
      <div className="mx-auto max-w-7xl animate-pulse px-4 pt-6 sm:px-6 lg:px-8">
        {/* breadcrumb */}
        <div className="h-4 w-64 rounded bg-sand-200" />
        {/* title + price */}
        <div className="mt-5 h-9 w-2/3 rounded bg-sand-200" />
        <div className="mt-3 h-4 w-32 rounded bg-sand-200" />
        <div className="mt-3 h-8 w-48 rounded bg-sand-200" />

        {/* grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* gallery */}
          <div>
            <div className="aspect-[4/3] w-full rounded-2xl bg-sand-200" />
            <div className="mt-3 grid grid-cols-5 gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="aspect-square rounded-xl bg-sand-200" />
              ))}
            </div>
          </div>
          {/* configurator */}
          <div className="space-y-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 rounded-2xl bg-sand-200" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
