
export default function ActivitiesLoading() {
  return (
    <main className="min-h-screen bg-surface-container-low px-4 py-6 md:px-6" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-64 animate-pulse rounded-md bg-surface-container-high" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-surface-container" />
        </div>
        <div className="h-24 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
          ))}
        </div>
        <p className="text-sm text-on-surface-variant">Carregando quadro...</p>
      </div>
    </main>
  );
}
