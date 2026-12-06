import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Pencil } from "lucide-react";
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

const COLUMNS: Array<{ status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "DONE"; title: string; tint: string }> = [
  { status: "PLANNED", title: "A fazer", tint: "bg-surface-container-low" },
  { status: "IN_PROGRESS", title: "Em progresso", tint: "bg-surface-container-low" },
  { status: "BLOCKED", title: "Em revisão", tint: "bg-surface-container-low" },
  { status: "DONE", title: "Concluído", tint: "bg-surface-container-low" },
];

function statusBadgeVariant(status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "DONE") {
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
      orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const grouped = {
    PLANNED: activities.filter((a) => a.status === "PLANNED"),
    IN_PROGRESS: activities.filter((a) => a.status === "IN_PROGRESS"),
    BLOCKED: activities.filter((a) => a.status === "BLOCKED"),
    DONE: activities.filter((a) => a.status === "DONE"),
  } as const;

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
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const items = grouped[column.status];
          return (
            <section key={column.status} className={`rounded-lg border border-outline-variant ${column.tint} p-3 md:p-4`}>
              <header className="mb-4 flex items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[16px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">{column.title}</h2>
                </div>
                <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-surface-container-high px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant tabular-nums">
                  {items.length}
                </span>
              </header>

              <div className="flex flex-col gap-3">
                {items.length === 0 ? (
                  <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-lowest/60 px-4 py-6 text-center text-[13px] text-on-surface-variant">
                    Nenhuma atividade.
                  </div>
                ) : (
                  items.map((activity) => (
                    <article key={activity.id} className="rounded-md border border-outline-variant bg-surface-container-lowest p-4 shadow-none">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold leading-5 text-on-surface">{activity.title}</p>
                          {activity.description ? (
                            <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-on-surface-variant">{activity.description}</p>
                          ) : null}
                        </div>
                        {canManage ? (
                          <Link href={`/activities/${activity.id}/edit`} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface" aria-label={`Editar ${activity.title}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant={statusBadgeVariant(activity.status)}>{formatActivityStatus(activity.status)}</Badge>
                        <span className="text-[12px] text-on-surface-variant">{activity.assignee.name}</span>
                      </div>

                      <div className="mt-3 flex items-center gap-2 border-t border-outline-variant pt-3 text-[12px] text-on-surface-variant">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span className="font-mono text-[11px]">{formatDateBr(activity.startDate)} - {formatDateBr(activity.endDate)}</span>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}
