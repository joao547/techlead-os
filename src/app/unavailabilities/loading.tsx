export default function UnavailabilitiesLoading() {
  return (
    <main className="min-h-screen bg-surface-container-low px-4 py-6 md:px-6" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-md bg-surface-container-high" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-surface-container" />
        </div>
        <div className="h-16 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
        <div className="h-72 animate-pulse rounded-xl border border-outline-variant bg-surface-container-lowest" />
        <p className="text-sm text-on-surface-variant">Carregando indisponibilidades...</p>
      </div>
    </main>
  );
}
