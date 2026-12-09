
export default function RootLoading() {
  return (
    <main className="min-h-screen bg-surface-container-low px-4 py-6 md:px-6" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-md bg-surface-container-high" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-surface-container" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
          <div className="h-64 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
        </div>
        <p className="text-sm text-on-surface-variant">Carregando...</p>
      </div>
    </main>
  );
}
