import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { ACTIVITY_STATUSES, formatActivityStatus, formatDateBr } from "@/lib/activities";
import { buildActivityWhere, parseActivityFilters } from "@/lib/activity-filters";

type Props = {
  searchParams?: Promise<{
    memberId?: string;
    status?: string;
    from?: string;
    to?: string;
  }>;
};

function statusVariant(status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "DONE") {
  switch (status) {
    case "DONE":
      return "success" as const;
    case "IN_PROGRESS":
      return "default" as const;
    case "BLOCKED":
      return "warning" as const;
    default:
      return "secondary" as const;
  }
}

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
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  return (
    <AppShell
      title="Atividades"
      description="Acompanhe entregas, responsáveis e prazos."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={canManage ? <Button asChild><Link href="/activities/new">Nova atividade</Link></Button> : undefined}
    >
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Lista de atividades</CardTitle>
              <CardDescription>Filtre por responsável, status e período.</CardDescription>
            </div>
            {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
          </div>

          <form className="grid gap-3 rounded-xl border bg-slate-50/70 p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto_auto] xl:items-end" method="get">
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
        <CardContent>
          {activities.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm font-medium text-slate-900">Nenhuma atividade encontrada.</p>
              <p className="mt-1 text-sm text-muted-foreground">Ajuste os filtros ou cadastre uma nova atividade.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Início</TableHead>
                  <TableHead>Fim</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage ? <TableHead className="text-right">Ações</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{activity.title}</div>
                      {activity.description ? <div className="mt-1 max-w-[420px] truncate text-xs text-muted-foreground">{activity.description}</div> : null}
                    </TableCell>
                    <TableCell>{activity.assignee.name}</TableCell>
                    <TableCell>{formatDateBr(activity.startDate)}</TableCell>
                    <TableCell>{formatDateBr(activity.endDate)}</TableCell>
                    <TableCell><Badge variant={statusVariant(activity.status)}>{formatActivityStatus(activity.status)}</Badge></TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm"><Link href={`/activities/${activity.id}/edit`}>Editar</Link></Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
