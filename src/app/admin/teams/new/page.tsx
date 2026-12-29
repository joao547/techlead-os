import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { TeamForm } from "../_components/TeamForm";
import { createTeamAction } from "../actions";

type Props = { searchParams?: Promise<{ teamId?: string }> };

export default async function NewTeamPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try { requireRole(session, ["TECH_LEAD"]); } catch { redirect("/forbidden"); }

  const { teamId, teams } = await resolveTeamContext((await searchParams) ?? {});
  const backHref = withTeamContext("/admin/teams", teamId);

  return (
    <AppShell
      title="Novo time"
      description="Crie um time para organizar membros e filtrar o contexto do sistema."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Button asChild variant="outline"><Link href={backHref}><ArrowLeft className="h-4 w-4" />Voltar</Link></Button>}
    >
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
          O seletor de time no topo afeta as telas operacionais. Cadastros administrativos (usuários, times e configurações) são globais.
        </div>
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-primary"><Users className="h-4 w-4" /></span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">Cadastrar time</CardTitle>
                <CardDescription>O nome deve identificar claramente a equipe.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
            <TeamForm action={createTeamAction} submitLabel="Criar time" teamId={teamId} />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
