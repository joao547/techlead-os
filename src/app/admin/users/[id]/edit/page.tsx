import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, UserRoundPen } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { UserForm } from "../../_components/UserForm";
import { updateUserAction } from "../../actions";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ teamId?: string }> };

export default async function EditAdminUserPage({ params, searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [{ teamId, teams }, user] = await Promise.all([
    resolveTeamContext((await searchParams) ?? {}),
    prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, isActive: true } }),
  ]);
  if (!user) notFound();
  const action = updateUserAction.bind(null, user.id);
  const backHref = withTeamContext("/admin/users", teamId);

  return (
    <AppShell
      title="Editar usuário"
      description="Atualize perfil, status e senha quando necessário."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Button asChild variant="outline"><Link href={backHref}><ArrowLeft className="h-4 w-4" />Voltar</Link></Button>}
    >
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
          O seletor de time no topo afeta as telas operacionais. Cadastros administrativos (usuários, times e configurações) são globais.
        </div>
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-primary"><UserRoundPen className="h-4 w-4" /></span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">{user.name}</CardTitle>
                <CardDescription>Alterar o perfil afeta as permissões deste acesso.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
            <UserForm action={action} submitLabel="Salvar alterações" isEdit teamId={teamId} defaultValues={{ name: user.name, email: user.email, role: user.role, isActive: user.isActive }} />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
