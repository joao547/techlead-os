import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatDateBr, formatUnavailabilityType } from "@/lib/unavailabilities";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";

type Props = { searchParams?: Promise<{ memberId?: string; teamId?: string }> };

export default async function UnavailabilitiesPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const resolvedSearchParams = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(resolvedSearchParams);
  const memberId = typeof resolvedSearchParams.memberId === "string" ? resolvedSearchParams.memberId : undefined;

  const [members, unavailabilities] = await Promise.all([
    prisma.teamMember.findMany({ where: teamId ? { teamId } : undefined, orderBy: [{ status: "asc" }, { name: "asc" }] }),
    prisma.memberUnavailability.findMany({
      where: { ...(memberId ? { teamMemberId: memberId } : {}), ...(teamId ? { teamMember: { teamId } } : {}) },
      include: { teamMember: true },
      orderBy: [{ startDate: "desc" }, { endDate: "desc" }],
    }),
  ]);

  return (
    <AppShell
      title="Indisponibilidades"
      description="Registre folgas e férias para evitar conflitos no planejamento."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={canManage ? <Button asChild><Link href={withTeamContext("/unavailabilities/new", teamId)}>Registrar indisponibilidade</Link></Button> : undefined}
    >
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Folgas e férias</CardTitle>
              <CardDescription>Períodos manuais por pessoa (sem recorrência no MVP).</CardDescription>
            </div>
            {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
          </div>

          <form className="grid gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-4 md:grid-cols-[minmax(0,320px)_auto_auto] md:items-end" method="get">
            {teamId ? <input type="hidden" name="teamId" value={teamId} /> : null}
            <div className="space-y-2">
              <Label htmlFor="memberId">Filtrar por pessoa</Label>
              <Select id="memberId" name="memberId" defaultValue={memberId ?? ""}>
                <option value="">Todas</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}{m.status === "INACTIVE" ? " (Inativo)" : ""}</option>
                ))}
              </Select>
            </div>
            <Button type="submit" variant="secondary">Filtrar</Button>
            {memberId ? <Button asChild variant="ghost"><Link href={withTeamContext("/unavailabilities", teamId)}>Limpar</Link></Button> : <div />}
          </form>
        </CardHeader>
        <CardContent>
          {unavailabilities.length === 0 ? (
            <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
              <p className="text-sm font-medium text-on-surface">Nenhuma indisponibilidade cadastrada.</p>
              <p className="mt-1 text-sm text-on-surface-variant">Cadastre folgas e férias para melhorar os alertas de agenda.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pessoa</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Início</TableHead>
                  <TableHead>Fim</TableHead>
                  <TableHead>Horas descontadas</TableHead>
                  <TableHead>Observação</TableHead>
                  {canManage ? <TableHead className="text-right">Ações</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {unavailabilities.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.teamMember.name}</TableCell>
                    <TableCell>
                      <Badge variant={item.type === "VACATION" ? "default" : "secondary"}>{formatUnavailabilityType(item.type)}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-on-surface-variant">{formatDateBr(item.startDate)}</TableCell>
                    <TableCell className="font-mono text-[12px] text-on-surface-variant">{formatDateBr(item.endDate)}</TableCell>
                    <TableCell className="font-mono text-[12px] text-on-surface-variant tabular-nums">{item.hoursDeducted != null ? `${Number(item.hoursDeducted)}h` : "-"}</TableCell>
                    <TableCell className="max-w-[280px] truncate text-on-surface-variant">{item.note || "-"}</TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm"><Link href={withTeamContext(`/unavailabilities/${item.id}/edit`, teamId)}>Editar</Link></Button>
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
