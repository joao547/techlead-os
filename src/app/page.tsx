import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Clock3, CircleAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { evaluateAvailabilityConflicts } from "@/lib/availability-conflicts";
import { formatActivityCode, formatDateBr } from "@/lib/activities";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { Button } from "@/components/ui/button";

function toUtcDay(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
}

function addDaysUtc(day: number, days: number): number {
  return day + days;
}

function toIsoDateUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" })
    .format(date)
    .replace(".", "");
}

function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(date);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart <= bEnd && aEnd >= bStart;
}

type Props = { searchParams?: Promise<{ teamId?: string }> };

export default async function Home({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const { teamId, teams } = await resolveTeamContext((await searchParams) ?? {});
  const today = new Date();
  const todayDay = toUtcDay(today);
  const in7Days = addDaysUtc(todayDay, 7);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0));
  const monthStartDay = toUtcDay(monthStart);
  const monthEndDay = toUtcDay(monthEnd);
  const todayIso = toIsoDateUtc(today);
  const ownMember = await prisma.teamMember.findFirst({ where: { userId: session.user.id }, select: { id: true, name: true } });
  const canManage = session.user.role === "TECH_LEAD";
  const canSeeAllDailies = canManage;

  const memberWhere = { status: "ACTIVE" as const, ...(teamId ? { teamId } : {}) };
  // UUID vazio válido para escopar um usuário sem vínculo a nenhum membro (retorna lista vazia sem erro de tipo).
  const NO_MEMBER_ID = "00000000-0000-0000-0000-000000000000";
  const ownDailyScope = canSeeAllDailies ? {} : { teamMemberId: ownMember?.id ?? NO_MEMBER_ID };
  const hasDailyScope = canSeeAllDailies || Boolean(ownMember);

  const [activeMembers, vacationMonth, allUnavailabilities, openActivities, riskDays, dailyEntriesToday, dailyImpedimentsRecent] = await Promise.all([
    prisma.teamMember.findMany({
      where: memberWhere,
      orderBy: { name: "asc" },
      select: { id: true, name: true, roleTitle: true },
    }),
    prisma.memberUnavailability.findMany({
      where: {
        type: "VACATION",
        teamMember: memberWhere,
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
      },
      include: { teamMember: { select: { name: true, roleTitle: true } } },
      orderBy: [{ startDate: "asc" }, { teamMember: { name: "asc" } }],
    }),
    prisma.memberUnavailability.findMany({
      where: { teamMember: memberWhere },
      select: { id: true, teamMemberId: true, type: true, startDate: true, endDate: true },
    }),
    prisma.activity.findMany({
      where: { status: { not: "DONE" }, assignee: memberWhere },
      include: { assignee: { select: { id: true, name: true } } },
      orderBy: [{ endDate: "asc" }, { startDate: "asc" }],
    }),
    getAvailabilityRiskDays(),
    prisma.dailyEntry.findMany({
      where: { date: new Date(`${todayIso}T00:00:00.000Z`), teamMember: { status: "ACTIVE", ...(teamId ? { teamId } : {}) }, ...ownDailyScope },
      select: { teamMemberId: true },
    }),
    prisma.dailyEntry.findMany({
      where: {
        teamMember: { status: "ACTIVE", ...(teamId ? { teamId } : {}) },
        date: { gte: new Date(`${toIsoDateUtc(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 6)))}T00:00:00.000Z`), lte: new Date(`${todayIso}T00:00:00.000Z`) },
        impediments: { not: null },
        ...ownDailyScope,
      },
      include: { teamMember: { select: { id: true, name: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 10,
    }),
  ]);

  const doneTodayIds = new Set(dailyEntriesToday.map((e) => e.teamMemberId));
  const dailyScopeMembers = canSeeAllDailies ? activeMembers : (ownMember ? activeMembers.filter((m) => m.id === ownMember.id) : []);
  const dailyPendingMembers = dailyScopeMembers.filter((m) => !doneTodayIds.has(m.id));
  const dailyDoneCount = dailyScopeMembers.length - dailyPendingMembers.length;
  const dailyImpediments = dailyImpedimentsRecent.filter((e) => (e.impediments ?? "").trim().length > 0).slice(0, 5);

  const unavailabilitiesByMember = new Map<string, typeof allUnavailabilities>();
  for (const item of allUnavailabilities) {
    const list = unavailabilitiesByMember.get(item.teamMemberId) ?? [];
    list.push(item);
    unavailabilitiesByMember.set(item.teamMemberId, list);
  }

  const awayTodayMemberIds = new Set<string>();
  for (const item of allUnavailabilities) {
    const start = toUtcDay(item.startDate);
    const end = toUtcDay(item.endDate);
    if (todayDay >= start && todayDay <= end) awayTodayMemberIds.add(item.teamMemberId);
  }

  const availableToday = activeMembers.filter((m) => !awayTodayMemberIds.has(m.id));

  const onVacationNow = vacationMonth
    .filter((v) => {
      const start = toUtcDay(v.startDate);
      const end = toUtcDay(v.endDate);
      return todayDay >= start && todayDay <= end;
    })
    .map((v) => ({ name: v.teamMember.name, role: v.teamMember.roleTitle, endDate: v.endDate }));

  const monthVacationPeople = new Map<string, { name: string; role: string; start: Date; end: Date }>();
  for (const v of vacationMonth) {
    const startDay = toUtcDay(v.startDate);
    const endDay = toUtcDay(v.endDate);
    if (!overlaps(startDay, endDay, monthStartDay, monthEndDay)) continue;
    if (!monthVacationPeople.has(v.teamMemberId)) {
      monthVacationPeople.set(v.teamMemberId, { name: v.teamMember.name, role: v.teamMember.roleTitle, start: v.startDate, end: v.endDate });
    }
  }

  const dueSoonActivities = openActivities.filter((a) => {
    const end = toUtcDay(a.endDate);
    return end >= todayDay && end <= in7Days;
  });

  const conflictItems = openActivities
    .map((activity) => {
      const result = evaluateAvailabilityConflicts({
        assigneeMemberId: activity.assigneeMemberId,
        assigneeName: activity.assignee.name,
        activityStartDate: activity.startDate.toISOString().slice(0, 10),
        activityEndDate: activity.endDate.toISOString().slice(0, 10),
        riskDays,
        unavailabilities: (unavailabilitiesByMember.get(activity.assigneeMemberId) ?? []).map((u) => ({
          id: u.id,
          type: u.type,
          startDate: u.startDate.toISOString().slice(0, 10),
          endDate: u.endDate.toISOString().slice(0, 10),
        })),
      });

      const direct = result.warnings.find((w) => w.type === "DIRECT_CONFLICT");
      const near = result.warnings.find((w) => w.type === "NEAR_END_RISK");
      const top = direct ?? near;
      if (!top) return null;
      return { activity, warning: top, kind: direct ? ("DIRECT_CONFLICT" as const) : ("NEAR_END_RISK" as const) };
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "DIRECT_CONFLICT" ? -1 : 1;
      return toUtcDay(a.activity.endDate) - toUtcDay(b.activity.endDate);
    });

  const directCount = conflictItems.filter((i) => i.kind === "DIRECT_CONFLICT").length;
  const riskCount = conflictItems.filter((i) => i.kind === "NEAR_END_RISK").length;

  const contextLabel = teamId ? (teams.find((t) => t.id === teamId)?.name ?? "Time selecionado") : "Todos os times";

  return (
    <AppShell
      title="Visão geral"
      description="Acompanhe o time, disponibilidade e atividades críticas do dia."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={undefined}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.6px] text-on-surface-variant">CONTEXTO</p>
            <p className="mt-1 text-sm text-on-surface-variant">Exibindo: <span className="font-semibold text-on-surface">{contextLabel}</span></p>
          </div>
        </div>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-on-surface-variant">Pessoas disponíveis hoje</p>
                <p className="mt-3 font-mono text-[32px] font-semibold leading-9 tracking-[-0.5px] text-on-surface">{availableToday.length}<span className="ml-1 text-base font-medium text-on-surface-variant">/{activeMembers.length}</span></p>
                <p className="mt-2 text-[13px] text-on-surface-variant">Sem folga/férias hoje no contexto selecionado.</p>
              </div>
              <div className="rounded-md border border-outline-variant bg-surface-container-low p-2 text-primary"><span className="block h-5 w-5 rounded-full border-2 border-current" aria-hidden="true" /></div>
            </div>
          </div>

          <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-on-surface-variant">Pessoas de férias no mês</p>
                <p className="mt-3 font-mono text-[32px] font-semibold leading-9 tracking-[-0.5px] text-on-surface">{monthVacationPeople.size}</p>
                <p className="mt-2 text-[13px] text-on-surface-variant capitalize">{monthLabel(today)} (sobreposição no mês)</p>
              </div>
              <div className="rounded-md border border-outline-variant bg-surface-container-low p-2 text-primary"><CalendarDays className="h-5 w-5" aria-hidden="true" /></div>
            </div>
          </div>

          <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[13px] font-medium text-on-surface-variant">Atividades próximas do prazo</p>
                <p className="mt-3 font-mono text-[32px] font-semibold leading-9 tracking-[-0.5px] text-on-surface">{dueSoonActivities.length}</p>
                <p className="mt-2 text-[13px] text-on-surface-variant">Vencem nos próximos 7 dias.</p>
              </div>
              <div className="rounded-md border border-outline-variant bg-surface-container-low p-2 text-warning"><Clock3 className="h-5 w-5" aria-hidden="true" /></div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 rounded-md border border-outline-variant bg-surface-container-lowest">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <div>
                <h2 className="font-display text-[20px] font-semibold leading-7 tracking-[-0.1px] text-on-surface">Disponibilidade do time</h2>
                <p className="mt-1 text-[13px] text-on-surface-variant">Quem está de férias agora e visão rápida do mês.</p>
              </div>
              <Link href={withTeamContext("/team-members?view=calendar", teamId)} className="text-[13px] font-semibold text-primary hover:underline">Ver calendário</Link>
            </div>

            <div className="grid gap-0 md:grid-cols-2">
              <div className="p-5 md:border-r md:border-outline-variant">
                <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">De férias agora</p>
                {onVacationNow.length === 0 ? (
                  <p className="mt-3 text-sm text-on-surface-variant">Ninguém de férias hoje.</p>
                ) : (
                  <ul className="mt-4 space-y-4">
                    {onVacationNow.slice(0, 4).map((person) => (
                      <li key={`${person.name}-${person.endDate.toISOString()}`} className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-[11px] font-semibold text-on-surface-variant">
                          {person.name.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-on-surface">{person.name}</p>
                          <p className="text-[12px] text-on-surface-variant">{person.role} • até {formatDateBr(person.endDate)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-5">
                <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Pessoas com férias no mês</p>
                {monthVacationPeople.size === 0 ? (
                  <p className="mt-3 text-sm text-on-surface-variant">Nenhuma férias registrada neste mês.</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {Array.from(monthVacationPeople.values()).slice(0, 5).map((p) => (
                      <li key={`${p.name}-${p.start.toISOString()}`} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-on-surface">{p.name}</p>
                          <p className="truncate text-[12px] text-on-surface-variant">{p.role}</p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-on-surface-variant">
                          {formatShortDate(p.start)} - {formatShortDate(p.end)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-md border border-outline-variant bg-surface-container-lowest">
            <div className="border-b border-outline-variant px-5 py-4">
              <h2 className="font-display text-[20px] font-semibold leading-7 tracking-[-0.1px] text-on-surface">Resumo do time</h2>
              <p className="mt-1 text-[13px] text-on-surface-variant">Panorama rápido para o Tech Lead.</p>
            </div>
            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-4 border-b border-outline-variant pb-3">
                <span className="text-[13px] text-on-surface-variant">Membros ativos</span>
                <span className="font-mono text-sm font-semibold text-on-surface">{activeMembers.length}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-outline-variant pb-3">
                <span className="text-[13px] text-on-surface-variant">Disponíveis hoje</span>
                <span className="font-mono text-sm font-semibold text-on-surface">{availableToday.length}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-outline-variant pb-3">
                <span className="text-[13px] text-on-surface-variant">Atividades em aberto</span>
                <span className="font-mono text-sm font-semibold text-on-surface">{openActivities.length}</span>
              </div>
              <div className="rounded-md border border-warning/40 bg-warning-container px-3 py-3">
                <div className="flex items-start gap-2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-on-warning-container" aria-hidden="true" />
                  <p className="text-[12px] leading-5 text-on-warning-container">
                    <span className="font-semibold">{directCount} conflito(s)</span> direto(s) e{" "}
                    <span className="font-semibold">{riskCount} risco(s)</span> próximo(s) em atividades abertas.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="rounded-md border border-outline-variant bg-surface-container-lowest">
          <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
            <div>
              <h2 className="font-display text-[20px] font-semibold leading-7 tracking-[-0.1px] text-on-surface">Daily / Standup</h2>
              <p className="mt-1 text-[13px] text-on-surface-variant">Registro diário do time (o que fez, o que fará e impedimentos).</p>
            </div>
            <Link href={withTeamContext("/daily", teamId)} className="text-[13px] font-semibold text-primary hover:underline">Abrir daily</Link>
          </div>
          <div className="grid gap-0 md:grid-cols-3">
            <div className="p-5 md:border-r md:border-outline-variant">
              <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Hoje</p>
              {hasDailyScope ? (
                <>
              <p className="mt-2 font-mono text-[28px] font-semibold tracking-[-0.4px] text-on-surface">{dailyDoneCount}<span className="ml-1 text-base font-medium text-on-surface-variant">/{dailyScopeMembers.length}</span></p>
              <p className="mt-1 text-[13px] text-on-surface-variant">registros enviados</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-on-surface-variant">Sem vínculo com membro do time.</p>
              )}
                      {canManage ? (
                <div className="mt-3">
                  <Button asChild variant="outline" size="sm"><Link href={withTeamContext(`/daily/new?date=${todayIso}`, teamId)}>Registrar daily</Link></Button>
                </div>
              ) : null}
            </div>
            <div className="p-5 md:border-r md:border-outline-variant">
              <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Pendentes hoje</p>
              {!hasDailyScope ? (
                <p className="mt-3 text-sm text-on-surface-variant">Sem vínculo com membro do time.</p>
              ) : dailyPendingMembers.length === 0 ? (
                <p className="mt-3 text-sm text-on-surface-variant">Todos registraram a daily.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {dailyPendingMembers.slice(0, 5).map((m) => (
                    <li key={m.id} className="text-[13px] text-on-surface">
                      <span className="font-medium">{m.name}</span>
                      <span className="text-on-surface-variant"> • {m.roleTitle}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="p-5">
              <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Impedimentos recentes</p>
              {!hasDailyScope ? (
                <p className="mt-3 text-sm text-on-surface-variant">Sem vínculo com membro do time.</p>
              ) : dailyImpediments.length === 0 ? (
                <p className="mt-3 text-sm text-on-surface-variant">Sem impedimentos registrados nos últimos dias.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {dailyImpediments.map((entry) => (
                    <li key={entry.id} className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-on-surface">{entry.teamMember.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-5 text-on-surface-variant">{entry.impediments}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-md border border-outline-variant bg-surface-container-lowest">
          <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
            <div>
              <h2 className="font-display text-[20px] font-semibold leading-7 tracking-[-0.1px] text-on-surface">Conflitos e riscos de agenda</h2>
              <p className="mt-1 text-[13px] text-on-surface-variant">Alertas não bloqueantes para ajudar no planejamento.</p>
            </div>
            <Link href={withTeamContext("/activities?conflicts=1", teamId)} className="text-[13px] font-semibold text-primary hover:underline">Ver no quadro</Link>
          </div>
          {conflictItems.length === 0 ? (
            <div className="p-5 text-sm text-on-surface-variant">Nenhum conflito ou risco próximo identificado nas atividades abertas.</div>
          ) : (
            <div className="divide-y divide-outline-variant">
              {conflictItems.slice(0, 6).map(({ activity, warning, kind }) => (
                <div key={activity.id} className="flex flex-col gap-2 px-5 py-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${kind === "DIRECT_CONFLICT" ? "bg-warning-container text-on-warning-container" : "bg-surface-container-high text-on-surface-variant border border-outline-variant"}`}>
                        {kind === "DIRECT_CONFLICT" ? "Conflito" : "Risco próximo"}
                      </span>
                      <p className="truncate text-[14px] font-medium text-on-surface">
                        <span className="font-mono text-[12px] text-on-surface-variant mr-2">{formatActivityCode(activity.activityNumber)}</span>
                        {activity.title}
                      </p>
                    </div>
                    <p className="mt-1 text-[12px] text-on-surface-variant">
                      {activity.assignee.name} • {formatDateBr(activity.startDate)} - {formatDateBr(activity.endDate)} • {warning.message}
                    </p>
                  </div>
                  <Link href={withTeamContext(`/activities/${activity.id}`, teamId)} className="text-[13px] font-semibold text-primary hover:underline shrink-0">Abrir</Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}





