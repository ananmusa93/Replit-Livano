export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6">
      <div className="mb-6 h-4 w-48 rounded bg-sand-200 animate-pulse" />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-square rounded-2xl bg-sand-200 animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 w-2/3 rounded bg-sand-200 animate-pulse" />
          <div className="h-6 w-1/3 rounded bg-sand-200 animate-pulse" />
          <div className="h-20 w-full rounded bg-sand-200 animate-pulse" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 w-full rounded-xl bg-sand-200 animate-pulse" />
          ))}
          <div className="h-12 w-full rounded-full bg-sand-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
