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
import { formatUserRole } from "@/lib/users";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";

type Props = { searchParams?: Promise<{ teamId?: string }> };

export default async function AdminUsersPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { teamId, teams } = await resolveTeamContext((await searchParams) ?? {});
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });

  return (
    <AppShell
      title="Usuários de acesso"
      description="Gerencie quem pode entrar no TechLead OS e qual perfil cada pessoa terá."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Button asChild><Link href={withTeamContext("/admin/users/new", teamId)}>Novo usuário</Link></Button>}
    >
      <div className="space-y-4">
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
          O seletor de time no topo afeta as telas operacionais. Cadastros administrativos (usuários, times e configurações) são globais.
        </div>
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Usuários cadastrados</CardTitle>
              <CardDescription>Perfis: Tech Lead (gestão) e Desenvolvedor (somente leitura).</CardDescription>
            </div>
            <Button asChild variant="outline"><Link href={withTeamContext("/admin/settings", teamId)}>Configurações</Link></Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Perfil</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[1%] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-on-surface">{user.name}</TableCell>
                    <TableCell className="font-mono text-[12px] text-on-surface-variant">{user.email}</TableCell>
                    <TableCell><Badge variant={user.role === "TECH_LEAD" ? "default" : "secondary"}>{formatUserRole(user.role)}</Badge></TableCell>
                    <TableCell><Badge variant={user.isActive ? "success" : "muted"}>{user.isActive ? "Ativo" : "Inativo"}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm"><Link href={withTeamContext(`/admin/users/${user.id}/edit`, teamId)}>Editar</Link></Button>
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
