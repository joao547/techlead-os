"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Não foi possível carregar as anotações</CardTitle>
          <CardDescription>Ocorreu um erro ao abrir esta tela. Tente novamente.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Button onClick={reset}>Tentar novamente</Button>
          <Button asChild variant="outline"><Link href="/">Voltar ao início</Link></Button>
        </CardContent>
      </Card>
    </div>
  );
}