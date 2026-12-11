function Block({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-surface-container-high ${className}`} aria-hidden="true" />;
}

export default function Loading() {
  return (
    <div className="min-h-screen bg-surface text-on-surface" aria-busy="true" aria-live="polite">
      <div className="border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 md:px-6">
          <Block className="h-8 w-8" />
          <Block className="h-5 w-32" />
        </div>
      </div>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-8">
        <div className="mb-6 space-y-2">
          <Block className="h-3 w-20" />
          <Block className="h-9 w-56" />
          <Block className="h-4 w-72 max-w-full" />
        </div>
        <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-5">
          <Block className="h-5 w-44" />
          <Block className="mt-2 h-4 w-72 max-w-full" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Block key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>
        <p className="sr-only">Carregando indisponibilidades.</p>
      </main>
    </div>
  );
}
