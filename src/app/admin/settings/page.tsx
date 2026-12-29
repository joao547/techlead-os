import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { AvailabilityRiskDaysForm } from "./_components/AvailabilityRiskDaysForm";
import { updateAvailabilityRiskDaysAction } from "./actions";

type Props = { searchParams?: Promise<{ teamId?: string }> };

export default async function AdminSettingsPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { teamId, teams } = await resolveTeamContext((await searchParams) ?? {});
  const riskDays = await getAvailabilityRiskDays();

  return (
    <AppShell
      title="Configurações"
      description="Ajuste parâmetros do MVP. Apenas Tech Lead pode alterar."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
    >
      <div className="grid gap-6">
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
          O seletor de time no topo afeta as telas operacionais. Cadastros administrativos (usuários, times e configurações) são globais.
        </div>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Alertas de disponibilidade</CardTitle>
            <CardDescription>
              Configure a janela de risco usada nos alertas não bloqueantes de conflito com folgas/férias.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AvailabilityRiskDaysForm
              action={updateAvailabilityRiskDaysAction}
              defaultValue={riskDays}
            />
          </CardContent>
        </Card>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Times</CardTitle>
            <CardDescription>Cadastre times e use o seletor global no topo para filtrar as telas.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline"><Link href={withTeamContext("/admin/teams", teamId)}>Gerenciar times</Link></Button>
          </CardContent>
        </Card>

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Usuários e perfis</CardTitle>
            <CardDescription>Gerencie quem acessa o TechLead OS e defina papéis (Tech Lead / Desenvolvedor).</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline"><Link href={withTeamContext("/admin/users", teamId)}>Gerenciar usuários</Link></Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
