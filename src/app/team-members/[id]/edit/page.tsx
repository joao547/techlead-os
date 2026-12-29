import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, UserRoundPen } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { TeamMemberForm } from "../../_components/TeamMemberForm";
import { updateTeamMemberAction } from "../../actions";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ teamId?: string }> };

export default async function EditTeamMemberPage({ params, searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [{ teamId, teams }, member, allTeams] = await Promise.all([
    resolveTeamContext((await searchParams) ?? {}),
    prisma.teamMember.findUnique({ where: { id } }),
    prisma.team.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }], select: { id: true, name: true, status: true } }),
  ]);
  if (!member) notFound();

  // Lista apenas times ativos; mantém o time atual mesmo se inativo para não travar a edição.
  const selectableTeams = allTeams.filter((team) => team.status === "ACTIVE" || team.id === member.teamId);

  const action = updateTeamMemberAction.bind(null, member.id);
  const backHref = withTeamContext("/team-members", teamId);

  return (
    <AppShell
      title="Editar membro"
      description="Atualize os dados do membro do time."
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
                <UserRoundPen className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">{member.name}</CardTitle>
                <CardDescription>Edite nome, função, time, status e saldo de horas.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
            <TeamMemberForm
              action={action}
              submitLabel="Salvar alterações"
              teams={selectableTeams}
              teamId={teamId}
              defaultValues={{
                name: member.name,
                roleTitle: member.roleTitle,
                status: member.status,
                hourBalance: String(member.hourBalance),
                teamId: member.teamId,
              }}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
