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
          <Block className="h-9 w-48" />
          <Block className="h-4 w-96 max-w-full" />
        </div>
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-md border border-outline-variant bg-surface-container-lowest p-5">
              <Block className="h-3 w-24" />
              <Block className="mt-3 h-10 w-16" />
              <Block className="mt-3 h-4 w-full" />
            </div>
          ))}
        </section>
        <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-md border border-outline-variant bg-surface-container-lowest p-6">
              <Block className="h-5 w-40" />
              <div className="mt-4 space-y-3">
                <Block className="h-16 w-full" />
                <Block className="h-16 w-full" />
                <Block className="h-16 w-full" />
              </div>
            </div>
          ))}
        </section>
        <p className="sr-only">Carregando informações do painel.</p>
      </main>
    </div>
  );
}
