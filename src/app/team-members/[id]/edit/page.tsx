import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { TeamMemberForm } from "../../_components/TeamMemberForm";
import { updateTeamMemberAction } from "../../actions";

type Props = { params: Promise<{ id: string }> };

export default async function EditTeamMemberPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const member = await prisma.teamMember.findUnique({ where: { id } });
  if (!member) notFound();

  const action = updateTeamMemberAction.bind(null, member.id);

  return (
    <AppShell
      title="Editar pessoa"
      description="Atualize os dados do membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/team-members">Voltar</Link></Button>}
    >
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>{member.name}</CardTitle>
          <CardDescription>Altere nome, função ou status.</CardDescription>
        </CardHeader>
        <CardContent>
          <TeamMemberForm
            action={action}
            submitLabel="Salvar alterações"
            defaultValues={{ name: member.name, roleTitle: member.roleTitle, status: member.status }}
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}
