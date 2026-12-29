import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, UserRoundPlus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { TeamMemberForm } from "../_components/TeamMemberForm";
import { createTeamMemberAction } from "../actions";

type Props = { searchParams?: Promise<{ teamId?: string }> };

export default async function NewTeamMemberPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const [{ teamId, teams }, allTeams] = await Promise.all([
    resolveTeamContext((await searchParams) ?? {}),
    prisma.team.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } }),
  ]);
  const backHref = withTeamContext("/team-members", teamId);

  return (
    <AppShell
      title="Cadastrar membro"
      description="Adicione uma pessoa ao time para planejar atividades e férias."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Button asChild variant="outline"><Link href={backHref}><ArrowLeft className="h-4 w-4" />Voltar</Link></Button>}
    >
      <div className="mx-auto w-full max-w-3xl">
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-primary">
                <UserRoundPlus className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">Nova pessoa</CardTitle>
                <CardDescription>Preencha os dados principais do membro do time.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
            <TeamMemberForm action={createTeamMemberAction} submitLabel="Criar pessoa" teams={allTeams} teamId={teamId} defaultValues={{ name: "", roleTitle: "", status: "ACTIVE", hourBalance: "0", teamId }} />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
