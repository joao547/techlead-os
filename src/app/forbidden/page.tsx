import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md border border-[#FECACA] bg-error-container text-error">
            <ShieldX className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle>Acesso não autorizado</CardTitle>
          <CardDescription>Seu perfil não possui permissão para acessar esta área.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/">Voltar para o início</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
