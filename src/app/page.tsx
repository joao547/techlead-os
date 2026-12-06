import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Clock3, CircleAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { formatDateBr } from "@/lib/activities";

function toUtcDay(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
}

function addDaysUtc(day: number, days: number): number {
  return day + days;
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

export default async function DashboardPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const now = new Date();
  const today = toUtcDay(now);
  const in7 = addDaysUtc(today, 7);
  const in10 = addDaysUtc(today, 10);
  const monthStart = toUtcDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));
  const monthEnd = toUtcDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)));

  const [riskDays, activities, unavailabilities, membersCount] = await Promise.all([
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
  ]);

  const activeActivities = activities.filter((a) => a.status !== "DONE");

  const dueSoon = activeActivities
    .filter((a) => {
      const end = toUtcDay(a.endDate);
      return end >= today && end <= in7;
    })
    .sort((a, b) => toUtcDay(a.endDate) - toUtcDay(b.endDate));

  const pending = activeActivities
    .map((activity) => {
      const aStart = toUtcDay(activity.startDate);
      const aEnd = toUtcDay(activity.endDate);
      const memberUnavs = unavailabilities.filter((u) => u.teamMemberId === activity.assigneeMemberId);
      const direct = memberUnavs.find((u) => overlaps(aStart, aEnd, toUtcDay(u.startDate), toUtcDay(u.endDate)));
      if (direct) {
        return {
          activity,
          reason: "Conflito com férias/folga",
          detail: `${activity.assignee.name} • ${direct.type === "VACATION" ? "Férias" : "Folga"} ${formatDateBr(direct.startDate)}-${formatDateBr(direct.endDate)}`,
        };
      }
      const near = memberUnavs.find((u) => {
        const gap = toUtcDay(u.startDate) - aEnd;
        return gap >= 0 && gap <= riskDays;
      });
      if (near) {
        const gap = toUtcDay(near.startDate) - aEnd;
        return {
          activity,
          reason: "Risco próximo de férias",
          detail: `${activity.assignee.name} • começa em ${gap} dia(s) após o prazo`,
        };
      }
      if (activity.status === "BLOCKED") {
        return {
          activity,
          reason: "Em revisão / pendência",
          detail: `${activity.assignee.name} • atividade marcada como em revisão`,
        };
      }
      return null;
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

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

  return (
    <AppShell
      title="Visão geral"
      description="Acompanhe o que precisa de atenção agora: prazos, pendências e férias do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-surface-variant">Perto do prazo</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{dueSoon.length}</span>
          <span className="text-[13px] leading-5 text-on-surface-variant">Atividades vencem nos próximos 7 dias</span>
        </article>

        <article className="rounded-md border border-warning bg-surface-container-lowest p-5 flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-warning-container">Com pendências</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{pending.length}</span>
          <span className="text-[13px] leading-5 text-on-warning-container">
            {pending.filter((p) => p.reason.includes("Conflito") || p.reason.includes("Risco")).length} com conflito de agenda
          </span>
        </article>

        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-surface-variant">Férias próximas</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{upcomingVacations.length}</span>
          <span className="text-[13px] leading-5 text-on-surface-variant">Saídas nos próximos 10 dias</span>
        </article>

        <article className="rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-[0.4px] text-on-surface-variant">Férias no mês</span>
          <span className="font-display text-[36px] leading-[44px] font-semibold tracking-[-0.5px] text-on-surface tabular-nums">{monthVacations.length}</span>
          <span className="text-[13px] leading-5 text-on-surface-variant">De {uniqueMonthMembers} membro(s) em {monthNameCap}</span>
        </article>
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
              <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4 text-sm text-on-surface-variant">Nenhuma atividade vencendo nos próximos 7 dias.</p>
            ) : dueSoon.slice(0, 5).map((activity) => (
              <Link key={activity.id} href={`/activities/${activity.id}`} className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4 hover:border-primary transition-colors">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">#{activity.id.slice(0, 6).toUpperCase()}</span>
                    <span className="text-[14px] font-semibold text-on-surface truncate">{activity.title}</span>
                  </div>
                  <p className="mt-1 text-[13px] text-on-surface-variant truncate">{activity.assignee.name}</p>
                </div>
                <span className="shrink-0 rounded bg-surface-container-high px-2 py-1 font-mono text-[11px] text-on-surface tabular-nums">Prazo {formatShortDate(activity.endDate)}</span>
              </Link>
            ))}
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
          <div className="flex flex-col gap-3">
            {pending.length === 0 ? (
              <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4 text-sm text-on-surface-variant">Nenhuma pendência identificada.</p>
            ) : pending.slice(0, 5).map((item) => (
              <Link key={item.activity.id} href={`/activities/${item.activity.id}/edit`} className="rounded-md border border-warning/50 bg-warning-container/30 p-4 hover:bg-warning-container/40 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-on-surface">{item.activity.title}</p>
                    <p className="mt-1 text-[13px] text-on-surface-variant">{item.detail}</p>
                  </div>
                  <span className="shrink-0 rounded bg-warning-container px-2 py-1 text-[11px] font-semibold text-on-warning-container">{item.reason}</span>
                </div>
              </Link>
            ))}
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
              <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4 text-sm text-on-surface-variant">Nenhuma saída nos próximos 10 dias.</p>
            ) : upcomingVacations.slice(0, 5).map((u) => {
              const start = toUtcDay(u.startDate);
              const daysUntil = start - today;
              return (
                <div key={u.id} className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4">
                  <div>
                    <p className="text-[14px] font-semibold text-on-surface">{u.teamMember.name}</p>
                    <p className="mt-1 text-[13px] text-on-surface-variant">
                      {u.type === "VACATION" ? "Férias" : "Folga"} • {formatDateBr(u.startDate)} a {formatDateBr(u.endDate)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-surface-container-high px-2 py-1 font-mono text-[11px] text-on-surface tabular-nums">
                    {daysUntil === 0 ? "Hoje" : `Em ${daysUntil} dia(s)`}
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
              <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/40 p-4 text-sm text-on-surface-variant">Nenhuma férias/folga registrada neste mês.</p>
            ) : monthVacations.slice(0, 6).map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low p-4">
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">{u.teamMember.name}</p>
                  <p className="mt-1 text-[13px] text-on-surface-variant">{u.type === "VACATION" ? "Férias" : "Folga"} • {formatDateBr(u.startDate)} a {formatDateBr(u.endDate)}</p>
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
    </AppShell>
  );
}

