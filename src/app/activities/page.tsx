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
import { ActivitiesBoard, type BoardActivity } from "./_components/ActivitiesBoard";

type Props = {
  searchParams?: Promise<{
    memberId?: string;
    status?: string;
    from?: string;
    to?: string;
  }>;
};

export default async function ActivitiesPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const resolvedSearchParams = (await searchParams) ?? {};
  const filters = parseActivityFilters({
    memberId: resolvedSearchParams.memberId,
    status: resolvedSearchParams.status,
    from: resolvedSearchParams.from,
    to: resolvedSearchParams.to,
  });

  const [members, activities] = await Promise.all([
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
    prisma.activity.findMany({
      where: buildActivityWhere(filters),
      include: { assignee: true },
      orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const boardItems: BoardActivity[] = activities.map((activity) => ({
    id: activity.id,
    title: activity.title,
    description: activity.description,
    status: activity.status,
    startDate: activity.startDate.toISOString(),
    endDate: activity.endDate.toISOString(),
    assigneeName: activity.assignee.name,
  }));

  return (
    <AppShell
      title="Quadro de atividades"
      description="Acompanhe o que precisa ser feito, o que está em andamento e o que foi concluído."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={canManage ? <Button asChild><Link href="/activities/new">Nova atividade</Link></Button> : undefined}
    >
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Filtros</CardTitle>
              <CardDescription>Refine o quadro por responsável, status e período.</CardDescription>
            </div>
            {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
          </div>

          <form className="grid gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto_auto] xl:items-end" method="get">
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
            <Button asChild variant="ghost"><Link href="/activities">Limpar</Link></Button>
          </form>
        </CardHeader>
        <CardContent className="pt-0">
          <ActivitiesBoard activities={boardItems} canManage={canManage} />
        </CardContent>
      </Card>
    </AppShell>
  );
}
