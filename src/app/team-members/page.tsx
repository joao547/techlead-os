import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { evaluateAvailabilityConflicts } from "@/lib/availability-conflicts";
import { TeamAvailabilityView } from "./_components/TeamAvailabilityView";

type Props = {
  searchParams?: Promise<{
    view?: string;
    month?: string;
    day?: string;
  }>;
};

function overlapsMonth(start: Date, end: Date, monthStart: string, monthEnd: string) {
  const s = start.toISOString().slice(0, 10);
  const e = end.toISOString().slice(0, 10);
  return s <= monthEnd && e >= monthStart;
}

export default async function TeamMembersPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const sp = (await searchParams) ?? {};

  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const fallbackMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const monthParam = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : fallbackMonth;
  const [yearStr, monthStr] = monthParam.split("-");
  const year = Number(yearStr) || now.getUTCFullYear();
  const monthIndex = Math.min(11, Math.max(0, (Number(monthStr) || (now.getUTCMonth() + 1)) - 1));
  const monthStart = new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10);
  const monthEnd = new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);

  const [members, unavailabilities, activities] = await Promise.all([
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
    prisma.memberUnavailability.findMany({
      include: { teamMember: true },
      orderBy: [{ startDate: "asc" }, { endDate: "asc" }],
    }),
    prisma.activity.findMany({
      include: { assignee: true },
      orderBy: [{ startDate: "asc" }],
    }),
  ]);

  const monthUnavailabilities = unavailabilities.filter((u) => overlapsMonth(u.startDate, u.endDate, monthStart, monthEnd));

  const unavailabilitiesByMember = new Map<string, typeof unavailabilities>();
  for (const u of monthUnavailabilities) {
    const list = unavailabilitiesByMember.get(u.teamMemberId) ?? [];
    list.push(u);
    unavailabilitiesByMember.set(u.teamMemberId, list);
  }

  const activitiesByUnavailabilityId = new Map<string, Array<{ id: string; title: string; startDate: string; endDate: string }>>();
  const seenByUnavailability = new Map<string, Set<string>>();

  for (const activity of activities) {
    const memberUnavs = unavailabilitiesByMember.get(activity.assigneeMemberId) ?? [];
    if (memberUnavs.length === 0) continue;
    const result = evaluateAvailabilityConflicts({
      assigneeMemberId: activity.assigneeMemberId,
      assigneeName: activity.assignee.name,
      activityStartDate: activity.startDate.toISOString().slice(0, 10),
      activityEndDate: activity.endDate.toISOString().slice(0, 10),
      riskDays: 0,
      unavailabilities: memberUnavs.map((u) => ({
        id: u.id,
        type: u.type,
        startDate: u.startDate.toISOString().slice(0, 10),
        endDate: u.endDate.toISOString().slice(0, 10),
      })),
    });

    for (const warning of result.warnings) {
      if (warning.type !== "DIRECT_CONFLICT") continue;
      const seen = seenByUnavailability.get(warning.unavailabilityId) ?? new Set<string>();
      if (seen.has(activity.id)) continue;
      seen.add(activity.id);
      seenByUnavailability.set(warning.unavailabilityId, seen);
      const list = activitiesByUnavailabilityId.get(warning.unavailabilityId) ?? [];
      list.push({
        id: activity.id,
        title: activity.title,
        startDate: activity.startDate.toISOString().slice(0, 10),
        endDate: activity.endDate.toISOString().slice(0, 10),
      });
      activitiesByUnavailabilityId.set(warning.unavailabilityId, list);
    }
  }

  const upcomingByMemberId = new Map<string, { type: "DAY_OFF" | "VACATION"; startDate: string; endDate: string }>();
  for (const u of unavailabilities) {
    const endIso = u.endDate.toISOString().slice(0, 10);
    if (endIso < todayIso) continue;
    if (!upcomingByMemberId.has(u.teamMemberId)) {
      upcomingByMemberId.set(u.teamMemberId, {
        type: u.type,
        startDate: u.startDate.toISOString().slice(0, 10),
        endDate: endIso,
      });
    }
  }

  const activeActivityCountByMemberId = new Map<string, number>();
  for (const a of activities) {
    if (a.status === "DONE") continue;
    activeActivityCountByMemberId.set(a.assigneeMemberId, (activeActivityCountByMemberId.get(a.assigneeMemberId) ?? 0) + 1);
  }

  return (
    <AppShell
      title="Time e férias"
      description="Consulte a lista do time e o calendário mensal de férias e folgas."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={
        canManage ? (
          <div className="flex items-center gap-2">
            <Button asChild variant="outline"><Link href="/unavailabilities/new">Registrar indisponibilidade</Link></Button>
            <Button asChild><Link href="/team-members/new">Cadastrar membro</Link></Button>
          </div>
        ) : undefined
      }
    >
      <TeamAvailabilityView
        members={members.map((m) => {
          const upcoming = upcomingByMemberId.get(m.id);
          return {
            id: m.id,
            name: m.name,
            roleTitle: m.roleTitle,
            status: m.status,
            hourBalance: Number(m.hourBalance),
            upcomingUnavailability: upcoming ?? null,
            activeActivitiesCount: activeActivityCountByMemberId.get(m.id) ?? 0,
          };
        })}
        unavailabilities={monthUnavailabilities.map((u) => ({
          id: u.id,
          teamMemberId: u.teamMemberId,
          teamMemberName: u.teamMember.name,
          teamMemberRole: u.teamMember.roleTitle,
          type: u.type,
          startDate: u.startDate.toISOString().slice(0, 10),
          endDate: u.endDate.toISOString().slice(0, 10),
          note: u.note,
          conflictingActivities: activitiesByUnavailabilityId.get(u.id) ?? [],
        }))}
        canManage={canManage}
        initialMonth={monthParam}
      />
    </AppShell>
  );
}
