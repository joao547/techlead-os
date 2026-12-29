import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { ACTIVITY_STATUSES, formatActivityStatus } from "@/lib/activities";
import { buildActivityWhere, parseActivityFilters } from "@/lib/activity-filters";
import { evaluateAvailabilityConflicts } from "@/lib/availability-conflicts";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { ActivitiesBoard, type BoardActivity } from "./_components/ActivitiesBoard";

type Props = {
  searchParams?: Promise<{
    memberId?: string;
    status?: string;
    from?: string;
    to?: string;
    q?: string;
    overdue?: string;
    conflicts?: string;
    teamId?: string;
  }>;
};

export default async function ActivitiesPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const resolvedSearchParams = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(resolvedSearchParams);
  const filters = parseActivityFilters({
    memberId: resolvedSearchParams.memberId,
    status: resolvedSearchParams.status,
    from: resolvedSearchParams.from,
    to: resolvedSearchParams.to,
    q: resolvedSearchParams.q,
    overdue: resolvedSearchParams.overdue,
    teamId,
  });
  const alertsOnly = resolvedSearchParams.conflicts === "1";
  const todayIso = new Date().toISOString().slice(0, 10);
  const hasActiveFilters = Boolean(
    filters.assigneeMemberId ||
      filters.status ||
      filters.from ||
      filters.to ||
      filters.q ||
      filters.overdue,
  );

  const [members, activities, unavailabilities, riskDays] = await Promise.all([
    prisma.teamMember.findMany({
      where: teamId ? { teamId } : undefined,
      orderBy: [{ status: "asc" }, { name: "asc" }],
    }),
    prisma.activity.findMany({
      where: buildActivityWhere(filters, { todayIso }),
      include: { assignee: true },
      orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.memberUnavailability.findMany({
      where: teamId ? { teamMember: { teamId } } : undefined,
      orderBy: [{ startDate: "asc" }, { endDate: "asc" }],
      select: { id: true, teamMemberId: true, type: true, startDate: true, endDate: true },
    }),
    getAvailabilityRiskDays(),
  ]);

  const unavailabilitiesByMember = new Map<string, typeof unavailabilities>();
  for (const unavailability of unavailabilities) {
    const list = unavailabilitiesByMember.get(unavailability.teamMemberId) ?? [];
    list.push(unavailability);
    unavailabilitiesByMember.set(unavailability.teamMemberId, list);
  }

  const boardItems: BoardActivity[] = activities.map((activity) => {
    const memberUnavs = unavailabilitiesByMember.get(activity.assigneeMemberId) ?? [];
    const result = evaluateAvailabilityConflicts({
      assigneeMemberId: activity.assigneeMemberId,
      assigneeName: activity.assignee.name,
      activityStartDate: activity.startDate.toISOString().slice(0, 10),
      activityEndDate: activity.endDate.toISOString().slice(0, 10),
      riskDays,
      unavailabilities: memberUnavs.map((u) => ({
        id: u.id,
        type: u.type,
        startDate: u.startDate.toISOString().slice(0, 10),
        endDate: u.endDate.toISOString().slice(0, 10),
      })),
    });

    const hasDirectConflict = result.warnings.some((w) => w.type === "DIRECT_CONFLICT");
    const hasNearRisk = result.warnings.some((w) => w.type === "NEAR_END_RISK");

    return {
      activityNumber: activity.activityNumber,
      id: activity.id,
      title: activity.title,
      description: activity.description,
      status: activity.status,
      startDate: activity.startDate.toISOString(),
      endDate: activity.endDate.toISOString(),
      assigneeMemberId: activity.assigneeMemberId,
      assigneeName: activity.assignee.name,
      hasDirectConflict,
      hasNearRisk,
      warningsCount: result.warnings.length,
    };
  });

  const visibleItems = alertsOnly
    ? boardItems.filter((i) => i.hasDirectConflict || i.hasNearRisk)
    : boardItems;

  const baseParams = new URLSearchParams();
  if (teamId) baseParams.set("teamId", teamId);
  if (filters.assigneeMemberId) baseParams.set("memberId", filters.assigneeMemberId);
  if (filters.status) baseParams.set("status", filters.status);
  if (filters.from) baseParams.set("from", filters.from);
  if (filters.to) baseParams.set("to", filters.to);
  if (filters.q) baseParams.set("q", filters.q);
  if (filters.overdue) baseParams.set("overdue", "1");
  const alertsParams = new URLSearchParams(baseParams);
  if (!alertsOnly) alertsParams.set("conflicts", "1");
  const alertsToggleHref = `/activities${alertsParams.toString() ? `?${alertsParams.toString()}` : ""}`;
  const clearHref = withTeamContext("/activities", teamId);

  return (
    <AppShell
      title="Quadro de atividades"
      description="Acompanhe o que precisa ser feito, o que está em andamento e o que foi concluído."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={canManage ? <Button asChild><Link href={withTeamContext("/activities/new", teamId)}>Nova atividade</Link></Button> : undefined}
    >
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Filtros</CardTitle>
              <CardDescription>Refine o quadro por busca, responsável, status e período.</CardDescription>
            </div>
            {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
          </div>

          <form className="space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-4" method="get">
            {teamId ? <input type="hidden" name="teamId" value={teamId} /> : null}
            {alertsOnly ? <input type="hidden" name="conflicts" value="1" /> : null}
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
              <div className="space-y-2">
                <Label htmlFor="q">Busca</Label>
                <Input
                  id="q"
                  name="q"
                  defaultValue={filters.q ?? ""}
                  placeholder="Título ou código (TL-001)"
                />
              </div>
              <label className="flex h-10 items-center gap-2 rounded-md border border-outline-variant bg-surface-container-lowest px-3 text-[13px] text-on-surface">
                <input
                  type="checkbox"
                  name="overdue"
                  value="1"
                  defaultChecked={Boolean(filters.overdue)}
                  className="h-4 w-4 rounded border-outline-variant accent-primary"
                />
                Apenas atrasadas
              </label>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto_auto] xl:items-end">
              <div className="space-y-2">
                <Label htmlFor="memberId">Responsável</Label>
                <Select id="memberId" name="memberId" defaultValue={filters.assigneeMemberId ?? ""}>
                  <option value="">Todos</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}{member.status === "INACTIVE" ? " (Inativo)" : ""}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={filters.status ?? ""}>
                  <option value="">Todos</option>
                  {ACTIVITY_STATUSES.map((status) => (
                    <option key={status} value={status}>{formatActivityStatus(status)}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="from">De</Label>
                <Input id="from" type="date" name="from" defaultValue={filters.from ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="to">Até</Label>
                <Input id="to" type="date" name="to" defaultValue={filters.to ?? ""} />
              </div>
              <Button type="submit" variant="secondary">Filtrar</Button>
              <Button asChild variant="ghost"><Link href={clearHref}>Limpar</Link></Button>
            </div>
          </form>
        </CardHeader>
        <CardContent className="pt-0">
          <ActivitiesBoard
            activities={visibleItems}
            canManage={canManage}
            alertsOnly={alertsOnly}
            alertsToggleHref={alertsToggleHref}
            hasActiveFilters={hasActiveFilters}
            clearFiltersHref={clearHref}
            teamId={teamId}
            members={members.map((m) => ({ id: m.id, name: m.name, status: m.status }))}
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}

