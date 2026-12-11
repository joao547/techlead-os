import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { AVAILABILITY_RISK_DAYS_KEY } from "@/lib/validators";
import { AvailabilityRiskDaysForm } from "./_components/AvailabilityRiskDaysForm";
import { updateAvailabilityRiskDaysAction } from "./actions";

export default async function AdminSettingsPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const riskDays = await getAvailabilityRiskDays();

  return (
    <AppShell
      title="ConfiguraÃ§Ãµes"
      description="Ajuste parÃ¢metros do MVP. Apenas Tech Lead pode alterar."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
    >
      <div className="grid gap-6">
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>UsuÃ¡rios de acesso</CardTitle>
            <CardDescription>Crie e gerencie contas de acesso (Tech Lead / Desenvolvedor).</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild><Link href="/admin/users">Gerenciar usuÃ¡rios</Link></Button>
          </CardContent>
        </Card>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Alerta de indisponibilidade</CardTitle>
            <CardDescription>
              Configure quantos dias aÃ§Ãµes de uma folga/fÃ©riasÃ£o sistema deve emitir aviso de risco.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-sm">
              <span className="font-medium text-on-surface">Chave:</span>{" "}
              <code className="rounded border border-outline-variant bg-surface-container-lowest px-1.5 py-0.5 font-mono text-[12px] text-on-surface">
                {AVAILABILITY_RISK_DAYS_KEY}
              </code>
            </div>
            <AvailabilityRiskDaysForm action={updateAvailabilityRiskDaysAction} defaultValue={riskDays} />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

