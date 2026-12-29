import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { UnavailabilityForm } from "../_components/UnavailabilityForm";
import { createUnavailabilityAction } from "../actions";

type Props = { searchParams?: Promise<{ teamMemberId?: string; teamId?: string }> };

export default async function NewUnavailabilityPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const sp = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(sp);
  const teamMembers = await prisma.teamMember.findMany({
    where: teamId ? { teamId } : undefined,
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  const preselectedMemberId = teamMembers.some((m) => m.id === sp.teamMemberId) ? sp.teamMemberId : undefined;

  return (
    <AppShell
      title="Registrar indisponibilidade"
      description="Cadastre uma folga ou férias para um membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Button asChild variant="outline"><Link href={withTeamContext("/unavailabilities", teamId)}><ArrowLeft className="h-4 w-4" />Voltar</Link></Button>}
    >
      <div className="mx-auto w-full max-w-3xl">
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
                <CalendarPlus className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">Dados da indisponibilidade</CardTitle>
                <CardDescription className="mt-1 text-[14px] leading-5">Informe pessoa, tipo e período.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <UnavailabilityForm
              action={createUnavailabilityAction}
              submitLabel="Criar indisponibilidade"
              teamMembers={teamMembers}
              teamId={teamId}
              defaultValues={preselectedMemberId ? { teamMemberId: preselectedMemberId, type: "DAY_OFF", startDate: "", endDate: "", note: "", hoursDeducted: "" } : undefined}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
