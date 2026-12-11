import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Clock3, CircleAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { evaluateAvailabilityConflicts } from "@/lib/availability-conflicts";
import { formatActivityCode, formatDateBr } from "@/lib/activities";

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

function relativeDueLabel(daysUntil: number): string {
  if (daysUntil < 0) return `Atrasada há ${Math.abs(daysUntil)} dia(s)`;
  if (daysUntil === 0) return "Vence hoje";
  if (daysUntil === 1) return "Vence amanhã";
  return `Em ${daysUntil} dia(s)`;
}

type PendingReason = "DIRECT_CONFLICT" | "NEAR_END_RISK" | "BLOCKED";

interface PendingItem {
  activity: {
    id: string;
    activityNumber: number;
    title: string;
    endDate: Date;
    assignee: { name: string };
  };
  reason: PendingReason;
  reasonLabel: string;
  detail: string;
}

function reasonLabel(reason: PendingReason): string {
  switch (reason) {
    case "DIRECT_CONFLICT":
      return "Conflito de agenda";
    case "NEAR_END_RISK":
      return "Risco próximo";
    case "BLOCKED":
      return "Bloqueada";
  }
}

export default async function DashboardPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const now = new Date();
  const today = toUtcDay(now);
  const in7 = addDaysUtc(today, 7);
  const in10 = addDaysUtc(today, 10);
  const monthStart = toUtcDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));
  const monthEnd = toUtcDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)));

  const todayIso = toIsoDateUtc(now);
  const ownMember = await prisma.teamMember.findFirst({ where: { userId: session.user.id }, select: { id: true } });
  const canSeeAllDailies = session.user.role === "TECH_LEAD";

  const [riskDays, activities, unavailabilities, membersCount, dailyImpediments] = await Promise.all([
    getAvailabilityRiskDays(),
    prisma.activity.findMany({
      include: { assignee: true },
      orderBy: [{ endDate: "asc" }, { startDate: "asc" }],
    }),
    prisma.memberUnavailability.findMany({
      include: { teamMember: true },
      orderBy: [{ startDate: "asc" }],
    }),
    prisma.teamMember.count(),
    prisma.dailyEntry.findMany({
      where: {
        date: new Date(`${todayIso}T00:00:00.000Z`),
        impediments: { not: null },
        ...(!canSeeAllDailies ? { teamMemberId: ownMember?.id ?? "__none__" } : {}),
      },
      include: { teamMember: { select: { name: true } } },
      orderBy: [{ teamMember: { name: "asc" } }],
    }),
  ]);

  const unavailabilitiesByMember = new Map<string, typeof unavailabilities>();
  for (const unavailability of unavailabilities) {
    const list = unavailabilitiesByMember.get(unavailability.teamMemberId) ?? [];
    list.push(unavailability);
    unavailabilitiesByMember.set(unavailability.teamMemberId, list);
  }

  const activeActivities = activities.filter((a) => a.status !== "DONE");

  const dueSoon = activeActivities
    .filter((a) => {
      const end = toUtcDay(a.endDate);
      return end >= today && end <= in7;
    })
    .sort((a, b) => toUtcDay(a.endDate) - toUtcDay(b.endDate));

  const pending: PendingItem[] = [];
  for (const activity of activeActivities) {
    const memberUnavs = unavailabilitiesByMember.get(activity.assigneeMemberId) ?? [];
    const conflictResult = evaluateAvailabilityConflicts({
      assigneeMemberId: activity.assigneeMemberId,
      assigneeName: activity.assignee.name,
      activityStartDate: toIsoDateUtc(activity.startDate),
      activityEndDate: toIsoDateUtc(activity.endDate),
      riskDays,
      unavailabilities: memberUnavs.map((u) => ({
        id: u.id,
        type: u.type,
        startDate: toIsoDateUtc(u.startDate),
        endDate: toIsoDateUtc(u.endDate),
      })),
    });

    const direct = conflictResult.warnings.find((w) => w.type === "DIRECT_CONFLICT");
    if (direct) {
      pending.push({
        activity,
        reason: "DIRECT_CONFLICT",
        reasonLabel: reasonLabel("DIRECT_CONFLICT"),
        detail: `${activity.assignee.name} — ${direct.message}`,
      });
      continue;
    }

    const near = conflictResult.warnings.find((w) => w.type === "NEAR_END_RISK");
    if (near) {
      pending.push({
        activity,
        reason: "NEAR_END_RISK",
        reasonLabel: reasonLabel("NEAR_END_RISK"),
        detail: `${activity.assignee.name} — ${near.message}`,
      });
      continue;
    }

    if (activity.status === "BLOCKED") {
      pending.push({
        activity,
        reason: "BLOCKED",
        reasonLabel: reasonLabel("BLOCKED"),
        detail: `${activity.assignee.name} — Atividade marcada como bloqueada.`,
      });
    }
  }

  const agendaConflictCount = pending.filter((p) => p.reason === "DIRECT_CONFLICT" || p.reason === "NEAR_END_RISK").length;

  const upcomingVacations = unavailabilities
    .filter((u) => {
      const start = toUtcDay(u.startDate);
      return start >= today && start <= in10;
    })
    .sort((a, b) => toUtcDay(a.startDate) - toUtcDay(b.startDate));

  const monthVacations = unavailabilities.filter((u) => overlaps(toUtcDay(u.startDate), toUtcDay(u.endDate), monthStart, monthEnd));

  const uniqueMonthMembers = new Set(monthVacations.map((u) => u.teamMemberId)).size;
  const monthName = monthLabel(now);
  const monthNameCap = monthName.charAt(0).toUpperCase() + monthName.slice(1);
  const dailyImpedimentsWithText = dailyImpediments.filter((d) => d.impediments && d.impediments.trim().length > 0);

  return (
    <AppShell
      title="Visão geral"
      description="Acompanhe o que precisa de atenção agora: prazos, pendências e férias do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/activities" className="group rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-1 transition-colors hover:border-primary/50 hover:bg-surface-container-low/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-surface-variant">Perto do prazo</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{dueSoon.length}</span>
          <span className="text-[13px] leading-5 text-on-surface-variant">Atividades com prazo nos próximos 7 dias</span>
          <span className="mt-2 text-[12px] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Ver atividades →</span>
        </Link>

        <Link href="/activities?conflicts=1" className="group rounded-md border border-warning bg-surface-container-lowest p-5 flex flex-col gap-1 transition-colors hover:bg-warning-container/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-warning-container">Com pendências</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{pending.length}</span>
          <span className="text-[13px] leading-5 text-on-warning-container">
            {agendaConflictCount} com conflito/risco de agenda
          </span>
          <span className="mt-2 text-[12px] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Ver alertas →</span>
        </Link>

        <Link href="/unavailabilities" className="group rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-1 transition-colors hover:border-primary/50 hover:bg-surface-container-low/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-surface-variant">Férias próximas</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{upcomingVacations.length}</span>
          <span className="text-[13px] leading-5 text-on-surface-variant">Saídas nos próximos 10 dias</span>
          <span className="mt-2 text-[12px] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Ver indisponibilidades →</span>
        </Link>

        <Link href="/team-members?view=calendar" className="group rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-1 transition-colors hover:border-primary/50 hover:bg-surface-container-low/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-surface-variant">Férias no mês</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{monthVacations.length}</span>
          <span className="text-[13px] leading-5 text-on-surface-variant">De {uniqueMonthMembers} membro(s) em {monthNameCap}</span>
          <span className="mt-2 text-[12px] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Abrir calendário →</span>
        </Link>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2 items-start">
        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <Clock3 className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Perto do prazo</h2>
            </div>
            <Link href="/activities" className="text-[12px] font-semibold text-primary hover:underline">Ver quadro</Link>
          </header>
          <div className="flex flex-col gap-3">
            {dueSoon.length === 0 ? (
              <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4">
                <p className="text-sm text-on-surface-variant">Nenhuma atividade com prazo nos próximos 7 dias.</p>
                <Link href="/activities" className="mt-2 inline-block text-[12px] font-semibold text-primary hover:underline">Abrir quadro de atividades</Link>
              </div>
            ) : dueSoon.slice(0, 5).map((activity) => {
              const daysUntil = toUtcDay(activity.endDate) - today;
              return (
                <Link key={activity.id} href={`/activities/${activity.id}`} className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4 hover:border-primary transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">{formatActivityCode(activity.activityNumber)}</span>
                      <span className="text-[14px] font-semibold text-on-surface truncate">{activity.title}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-on-surface-variant truncate">{activity.assignee.name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="block rounded bg-surface-container-high px-2 py-1 font-mono text-[11px] text-on-surface tabular-nums">Prazo {formatShortDate(activity.endDate)}</span>
                    <span className={`mt-1 block text-[11px] font-semibold ${daysUntil <= 1 ? "text-warning" : "text-on-surface-variant"}`}>{relativeDueLabel(daysUntil)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </article>

        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <CircleAlert className="h-5 w-5 text-warning" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Com pendências</h2>
            </div>
            <span className="rounded-full bg-warning-container px-2 py-0.5 text-[11px] font-semibold text-on-warning-container">{pending.length} itens</span>
          </header>
          <p className="text-[12px] text-on-surface-variant">Critério: conflito direto de agenda, risco próximo de indisponibilidade ou atividade bloqueada.</p>
          <div className="flex flex-col gap-3">
            {pending.length === 0 ? (
              <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4">
                <p className="text-sm text-on-surface-variant">Nenhuma pendência identificada.</p>
                <p className="mt-1 text-[12px] text-on-surface-variant">Conflitos e riscos de agenda aparecerão aqui quando existirem.</p>
              </div>
            ) : pending.slice(0, 5).map((item) => (
              <Link key={`${item.activity.id}-${item.reason}`} href={`/activities/${item.activity.id}`} className={`rounded-md border p-4 transition-colors ${item.reason === "DIRECT_CONFLICT" ? "border-error/40 bg-error-container/20 hover:bg-error-container/30" : "border-warning/50 bg-warning-container/30 hover:bg-warning-container/40"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">{formatActivityCode(item.activity.activityNumber)}</span>
                      <p className="truncate text-[14px] font-semibold text-on-surface">{item.activity.title}</p>
                    </div>
                    <p className="mt-1 text-[13px] text-on-surface-variant">{item.detail}</p>
                    <p className="mt-1 text-[12px] text-on-surface-variant">Prazo: {formatDateBr(item.activity.endDate)}</p>
                  </div>
                  <span className={`shrink-0 rounded px-2 py-1 text-[11px] font-semibold ${item.reason === "DIRECT_CONFLICT" ? "bg-error-container text-on-error-container" : "bg-warning-container text-on-warning-container"}`}>{item.reasonLabel}</span>
                </div>
              </Link>
            ))}
            {pending.length > 5 ? (
              <Link href="/activities?conflicts=1" className="text-[12px] font-semibold text-primary hover:underline">Ver todos os alertas ({pending.length})</Link>
            ) : null}
          </div>
        </article>

        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Férias próximas</h2>
            </div>
            <Link href="/unavailabilities" className="text-[12px] font-semibold text-primary hover:underline">Ver calendário</Link>
          </header>
          <div className="flex flex-col gap-3">
            {upcomingVacations.length === 0 ? (
              <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4">
                <p className="text-sm text-on-surface-variant">Nenhuma saída nos próximos 10 dias.</p>
                <Link href="/unavailabilities/new" className="mt-2 inline-block text-[12px] font-semibold text-primary hover:underline">Registrar indisponibilidade</Link>
              </div>
            ) : upcomingVacations.slice(0, 5).map((u) => {
              const start = toUtcDay(u.startDate);
              const daysUntil = start - today;
              return (
                <div key={u.id} className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4">
                  <div>
                    <p className="text-[14px] font-semibold text-on-surface">{u.teamMember.name}</p>
                    <p className="mt-1 text-[13px] text-on-surface-variant">
                      {u.type === "VACATION" ? "Férias" : "Folga"} — {formatDateBr(u.startDate)} a {formatDateBr(u.endDate)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-surface-container-high px-2 py-1 font-mono text-[11px] text-on-surface tabular-nums">
                    {daysUntil === 0 ? "Hoje" : daysUntil === 1 ? "Amanhã" : `Em ${daysUntil} dia(s)`}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Férias no mês</h2>
            </div>
            <span className="text-[12px] font-semibold text-on-surface-variant">{monthNameCap}</span>
          </header>
          <div className="flex flex-col gap-3">
            {monthVacations.length === 0 ? (
              <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4">
                <p className="text-sm text-on-surface-variant">Nenhuma férias/folga registrada neste mês.</p>
                <Link href="/team-members?view=calendar" className="mt-2 inline-block text-[12px] font-semibold text-primary hover:underline">Abrir calendário do time</Link>
              </div>
            ) : monthVacations.slice(0, 6).map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4">
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">{u.teamMember.name}</p>
                  <p className="mt-1 text-[13px] text-on-surface-variant">{u.type === "VACATION" ? "Férias" : "Folga"} — {formatDateBr(u.startDate)} a {formatDateBr(u.endDate)}</p>
                </div>
                <span className="shrink-0 rounded bg-surface-container-high px-2 py-1 font-mono text-[11px] text-on-surface-variant tabular-nums">
                  {formatShortDate(u.startDate)} - {formatShortDate(u.endDate)}
                </span>
              </div>
            ))}
            <p className="text-[12px] text-on-surface-variant">Total de membros no time: {membersCount}.</p>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-6 items-start">
        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <CircleAlert className="h-5 w-5 text-warning" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Impedimentos do dia</h2>
            </div>
            <Link href="/daily" className="text-[12px] font-semibold text-primary hover:underline">Ver daily</Link>
          </header>
          <div className="flex flex-col gap-3">
            {dailyImpedimentsWithText.length === 0 ? (
              <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4">
                <p className="text-sm text-on-surface-variant">Nenhum impedimento registrado na daily de hoje.</p>
                <Link href="/daily" className="mt-2 inline-block text-[12px] font-semibold text-primary hover:underline">Abrir daily</Link>
              </div>
            ) : dailyImpedimentsWithText.map((entry) => (
              <div key={entry.id} className="rounded-md border border-warning/40 bg-warning-container/20 p-4">
                <p className="text-[14px] font-semibold text-on-surface">{entry.teamMember.name}</p>
                <p className="mt-1 whitespace-pre-wrap text-[13px] leading-5 text-on-surface-variant">{entry.impediments}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </AppShell>
  );
}
