import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { evaluateAvailabilityConflicts } from "@/lib/availability-conflicts";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { TeamAvailabilityView } from "./_components/TeamAvailabilityView";

type Props = {
  searchParams?: Promise<{
    view?: string;
    month?: string;
    day?: string;
    teamId?: string;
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
  const { teamId, teams } = await resolveTeamContext(sp);

  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const fallbackMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const monthParam = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : fallbackMonth;
  const [yStr, mStr] = monthParam.split("-");
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const monthStartIso = new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10);
  const monthEndIso = new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);

  const memberWhere = teamId ? { teamId } : undefined;
  const [members, unavailabilities, activeActivities] = await Promise.all([
    prisma.teamMember.findMany({ where: memberWhere, orderBy: [{ status: "asc" }, { name: "asc" }] }),
    prisma.memberUnavailability.findMany({
      where: teamId ? { teamMember: { teamId } } : undefined,
      include: { teamMember: true },
      orderBy: [{ startDate: "asc" }, { endDate: "asc" }],
    }),
    prisma.activity.findMany({
      where: { status: { not: "DONE" }, ...(teamId ? { assignee: { teamId } } : {}) },
      select: { id: true, title: true, startDate: true, endDate: true, assigneeMemberId: true },
    }),
  ]);

  const membersForView = members.map((member) => {
    const upcoming = unavailabilities.find(
      (u) => u.teamMemberId === member.id && u.endDate.toISOString().slice(0, 10) >= todayIso,
    );
    return {
      id: member.id,
      name: member.name,
      roleTitle: member.roleTitle,
      status: member.status,
      hourBalance: Number(member.hourBalance),
      activeActivitiesCount: activeActivities.filter((a) => a.assigneeMemberId === member.id).length,
      upcomingUnavailability: upcoming
        ? {
            type: upcoming.type,
            startDate: upcoming.startDate.toISOString().slice(0, 10),
            endDate: upcoming.endDate.toISOString().slice(0, 10),
          }
        : null,
    };
  });

  const monthUnavailabilities = unavailabilities.filter((u) => overlapsMonth(u.startDate, u.endDate, monthStartIso, monthEndIso));
  const memberUnavsByMember = new Map<string, typeof unavailabilities>();
  for (const u of monthUnavailabilities) {
    const list = memberUnavsByMember.get(u.teamMemberId) ?? [];
    list.push(u);
    memberUnavsByMember.set(u.teamMemberId, list);
  }

  const unavailabilitiesForView = monthUnavailabilities.map((u) => {
    const memberUnavs = (memberUnavsByMember.get(u.teamMemberId) ?? []).map((x) => ({
      id: x.id,
      type: x.type,
      startDate: x.startDate.toISOString().slice(0, 10),
      endDate: x.endDate.toISOString().slice(0, 10),
    }));
    const memberActivities = activeActivities.filter((a) => a.assigneeMemberId === u.teamMemberId);
    const conflictingActivities = memberActivities.filter((activity) => {
      const result = evaluateAvailabilityConflicts({
        assigneeMemberId: u.teamMemberId,
        assigneeName: u.teamMember.name,
        activityStartDate: activity.startDate.toISOString().slice(0, 10),
        activityEndDate: activity.endDate.toISOString().slice(0, 10),
        riskDays: 0,
        unavailabilities: memberUnavs,
      });
      return result.warnings.some((w) => w.type === "DIRECT_CONFLICT");
    });

    return {
      id: u.id,
      teamMemberId: u.teamMemberId,
      teamMemberName: u.teamMember.name,
      teamMemberRole: u.teamMember.roleTitle,
      type: u.type,
      startDate: u.startDate.toISOString().slice(0, 10),
      endDate: u.endDate.toISOString().slice(0, 10),
      note: u.note,
      conflictingActivities: conflictingActivities.map((a) => ({
        id: a.id,
        title: a.title,
        startDate: a.startDate.toISOString().slice(0, 10),
        endDate: a.endDate.toISOString().slice(0, 10),
      })),
    };
  });

  return (
    <AppShell
      title="Time e férias"
      description="Visualize o time e o calendário mensal de disponibilidade."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={canManage ? <Button asChild><Link href={withTeamContext("/team-members/new", teamId)}>Novo membro</Link></Button> : undefined}
    >
      <TeamAvailabilityView
        members={membersForView}
        unavailabilities={unavailabilitiesForView}
        canManage={canManage}
        initialMonth={monthParam}
      />
    </AppShell>
  );
}
