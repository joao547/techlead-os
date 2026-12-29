import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatTeamStatus } from "@/lib/teams";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";

type Props = { searchParams?: Promise<{ teamId?: string }> };

export default async function AdminTeamsPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const sp = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(sp);
  const rows = await prisma.team.findMany({
    orderBy: [{ status: "asc" }, { name: "asc" }],
    include: { _count: { select: { members: true } } },
  });

  return (
    <AppShell
      title="Times"
      description="Cadastre times para filtrar o contexto do quadro e das pessoas."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Button asChild><Link href={withTeamContext("/admin/teams/new", teamId)}>Novo time</Link></Button>}
    >
      <div className="space-y-4">
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
          O seletor de time no topo afeta as telas operacionais. Cadastros administrativos (usuários, times e configurações) são globais.
        </div>
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Times cadastrados</CardTitle>
              <CardDescription>Um membro pode pertencer a no máximo 1 time. Times inativos não aparecem no seletor.</CardDescription>
            </div>
            <Button asChild variant="outline"><Link href={withTeamContext("/admin/settings", teamId)}>Configurações</Link></Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Membros</TableHead>
                  <TableHead className="w-[1%] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-[13px] text-on-surface-variant">Nenhum time cadastrado.</TableCell>
                  </TableRow>
                ) : rows.map((team) => (
                  <TableRow key={team.id}>
                    <TableCell className="font-medium text-on-surface">{team.name}</TableCell>
                    <TableCell><Badge variant={team.status === "ACTIVE" ? "success" : "secondary"}>{formatTeamStatus(team.status)}</Badge></TableCell>
                    <TableCell className="font-mono text-[12px] text-on-surface-variant">{team._count.members}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm"><Link href={withTeamContext(`/admin/teams/${team.id}/edit`, teamId)}>Editar</Link></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
