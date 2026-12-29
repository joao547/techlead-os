import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Pencil, UserRound } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatActivityCode, formatActivityStatus, formatDateBr } from "@/lib/activities";
import { evaluateActivityAssignmentConflicts } from "@/lib/availability-service";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { ActivityImpediments } from "../_components/ActivityImpediments";
import { createImpedimentAction, resolveImpedimentAction } from "../impediment-actions";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ teamId?: string }> };

function statusBadgeVariant(status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "DONE") {
  switch (status) {
    case "DONE": return "success" as const;
    case "IN_PROGRESS": return "default" as const;
    case "BLOCKED": return "warning" as const;
    default: return "secondary" as const;
  }
}

function formatDateTimeBr(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default async function ActivityDetailPage({ params, searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  const canManage = hasRole(session, ["TECH_LEAD"]);
  const { id } = await params;
  const [{ teamId, teams }, activity] = await Promise.all([
    resolveTeamContext((await searchParams) ?? {}),
    prisma.activity.findUnique({
      where: { id },
      include: {
        assignee: true,
        impediments: {
          include: { createdByUser: { select: { name: true } }, resolvedByUser: { select: { name: true } } },
          orderBy: [{ isResolved: "asc" }, { createdAt: "desc" }],
        },
      },
    }),
  ]);
  if (!activity) notFound();

  const start = activity.startDate.toISOString().slice(0, 10);
  const end = activity.endDate.toISOString().slice(0, 10);
  const conflictResult = await evaluateActivityAssignmentConflicts({
    assigneeMemberId: activity.assigneeMemberId,
    activityStartDate: start,
    activityEndDate: end,
    activityId: activity.id,
  });

  const createAction = createImpedimentAction.bind(null, activity.id);
  const impediments = activity.impediments.map((item) => ({
    id: item.id,
    reason: item.reason,
    resolution: item.resolution,
    isResolved: item.isResolved,
    createdAt: formatDateTimeBr(item.createdAt),
    resolvedAt: item.resolvedAt ? formatDateTimeBr(item.resolvedAt) : null,
    createdByName: item.createdByUser?.name ?? null,
    resolvedByName: item.resolvedByUser?.name ?? null,
  }));

  return (
    <AppShell
      title="Detalhes da atividade"
      description="Visualize o contexto da atividade, responsável, impedimentos e possíveis conflitos de agenda."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={
        <div className="flex items-center gap-2">
          <Button asChild variant="outline"><Link href={withTeamContext("/activities", teamId)}><ArrowLeft className="h-4 w-4" />Voltar ao quadro</Link></Button>
          {canManage ? <Button asChild><Link href={withTeamContext(`/activities/${activity.id}/edit`, teamId)}><Pencil className="h-4 w-4" />Editar</Link></Button> : null}
        </div>
      }
    >
      <div className="mx-auto w-full max-w-5xl space-y-6">
        {conflictResult.hasWarnings ? (
          <div className="rounded-md border border-warning/40 bg-warning-container px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-warning/40 text-[11px] font-bold text-on-warning-container">!</span>
              <div className="space-y-2">
                <p className="text-[14px] font-semibold text-on-warning-container">Conflito de agenda identificado</p>
                <ul className="space-y-1 text-[13px] leading-5 text-on-warning-container/90">
                  {conflictResult.warnings.map((warning) => (
                    <li key={`${warning.unavailabilityId}-${warning.type}`} className="list-disc ml-4">
                      <span className="font-semibold">{warning.type === "DIRECT_CONFLICT" ? "Conflito direto" : "Risco próximo"}:</span>{" "}
                      {warning.message}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
          <Card className="lg:col-span-2 border-outline-variant bg-surface-container-lowest">
            <CardHeader className="border-b border-outline-variant">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[12px] font-medium text-on-surface-variant">{formatActivityCode(activity.activityNumber)}</p>
                  <CardTitle className="mt-1 font-display text-[24px] leading-8 tracking-[-0.25px]">{activity.title}</CardTitle>
                  <CardDescription className="mt-1">Detalhes e observações da atividade.</CardDescription>
                </div>
                <Badge variant={statusBadgeVariant(activity.status)}>{formatActivityStatus(activity.status)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div>
                <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Observações</p>
                <div className="mt-2 rounded-md border border-outline-variant bg-surface-container-low p-4 text-[14px] leading-6 text-on-surface whitespace-pre-wrap">
                  {activity.description?.trim() || "Sem observações registradas."}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-outline-variant bg-surface-container-lowest">
            <CardHeader className="border-b border-outline-variant">
              <CardTitle className="font-display text-[18px]">Planejamento</CardTitle>
              <CardDescription>Responsável e período.</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
                  <UserRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Responsável</p>
                  <p className="text-[14px] font-medium text-on-surface">{activity.assignee.name}</p>
                  <p className="text-[12px] text-on-surface-variant">{activity.assignee.roleTitle}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-outline-variant pt-4">
                <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Período</p>
                  <p className="font-mono text-[13px] text-on-surface">{formatDateBr(activity.startDate)} - {formatDateBr(activity.endDate)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <ActivityImpediments
          activityId={activity.id}
          canManage={canManage}
          impediments={impediments}
          createAction={createAction}
          resolveAction={resolveImpedimentAction}
        />
      </div>
    </AppShell>
  );
}
