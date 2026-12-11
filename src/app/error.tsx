"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Erro registrado pelo boundary do Next.js; sem expor detalhes sensíveis na UI.
  }, []);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6 py-16">
      <div className="w-full max-w-lg rounded-md border border-outline-variant bg-surface-container-lowest p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-error-container text-on-error-container">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">Erro ao carregar</p>
        <h2 className="mt-2 font-display text-[24px] font-semibold tracking-[-0.2px] text-on-surface">Não foi possível carregar esta página</h2>
        <p className="mt-3 text-sm leading-6 text-on-surface-variant">
          Ocorreu um problema ao carregar as informações. Tente novamente em instantes.
        </p>
        <div className="mt-6 flex justify-center">
          <Button type="button" onClick={reset}>Tentar novamente</Button>
        </div>
      </div>
    </div>
  );
}
