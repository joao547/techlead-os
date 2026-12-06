import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatTeamMemberStatus } from "@/lib/team-members";
import { toggleTeamMemberStatusAction } from "./actions";

export default async function TeamMembersPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const members = await prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] });

  return (
    <AppShell
      title="Time e férias"
      description="Cadastre membros do time e acompanhe status."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={canManage ? <Button asChild><Link href="/team-members/new">Cadastrar membro</Link></Button> : undefined}
    >
      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Membros do time</CardTitle>
            <CardDescription>Nome, função e status dos membros.</CardDescription>
          </div>
          {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
              <p className="text-sm font-medium text-on-surface">Nenhuma pessoa cadastrada ainda.</p>
              <p className="mt-1 text-sm text-on-surface-variant">Comece cadastrando os membros do seu time.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Função</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage ? <TableHead className="text-right">Ações</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.name}</TableCell>
                    <TableCell className="text-on-surface-variant">{member.roleTitle}</TableCell>
                    <TableCell>
                      <Badge variant={member.status === "ACTIVE" ? "success" : "muted"}>{formatTeamMemberStatus(member.status)}</Badge>
                    </TableCell>
                    {canManage ? (
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button asChild variant="outline" size="sm"><Link href={`/team-members/${member.id}/edit`}>Editar</Link></Button>
                          <form action={toggleTeamMemberStatusAction}>
                            <input type="hidden" name="id" value={member.id} />
                            <input type="hidden" name="currentStatus" value={member.status} />
                            <Button type="submit" variant="secondary" size="sm">
                              {member.status === "ACTIVE" ? "Inativar" : "Ativar"}
                            </Button>
                          </form>
                        </div>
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

