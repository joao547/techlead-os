"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-surface-container-low flex items-center justify-center px-6">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>Não foi possível carregar esta página</CardTitle>
          <CardDescription>
            Ocorreu um erro inesperado. Tente novamente. Se o problema continuar, volte para o início.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={reset}>Tentar novamente</Button>
          <Button asChild variant="outline">
            <Link href="/">Ir para o início</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
