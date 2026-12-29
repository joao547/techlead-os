import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarClock } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { UnavailabilityForm } from "../../_components/UnavailabilityForm";
import { updateUnavailabilityAction } from "../../actions";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ teamId?: string }> };

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditUnavailabilityPage({ params, searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [{ teamId, teams }, item] = await Promise.all([
    resolveTeamContext((await searchParams) ?? {}),
    prisma.memberUnavailability.findUnique({ where: { id }, include: { teamMember: true } }),
  ]);
  if (!item) notFound();

  const teamMembers = await prisma.teamMember.findMany({
    where: teamId ? { OR: [{ teamId }, { id: item.teamMemberId }] } : undefined,
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });

  const action = updateUnavailabilityAction.bind(null, item.id);

  return (
    <AppShell
      title="Editar indisponibilidade"
      description="Atualize o período ou tipo de indisponibilidade."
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
                <CalendarClock className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[12px] font-medium leading-4 text-on-surface-variant">Time e férias</p>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">Dados da indisponibilidade</CardTitle>
                <CardDescription className="mt-1 text-[14px] leading-5">Ajuste pessoa, tipo, período ou observação de {item.teamMember.name}.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <UnavailabilityForm
              action={action}
              submitLabel="Salvar alterações"
              teamMembers={teamMembers}
              teamId={teamId}
              mode="edit"
              defaultValues={{
                teamMemberId: item.teamMemberId,
                type: item.type,
                startDate: toDateInputValue(item.startDate),
                endDate: toDateInputValue(item.endDate),
                note: item.note ?? "",
                hoursDeducted: item.hoursDeducted != null ? String(item.hoursDeducted) : "",
              }}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
