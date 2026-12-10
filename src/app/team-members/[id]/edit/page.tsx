import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, UserRoundPen } from "lucide-react";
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
      title="Editar membro"
      description="Atualize os dados do membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/team-members"><ArrowLeft className="h-4 w-4" />Voltar</Link></Button>}
    >
      <div className="mx-auto w-full max-w-3xl">
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
                <UserRoundPen className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">{member.name}</CardTitle>
                <CardDescription className="mt-1 text-[14px] leading-5">Altere nome, função ou status.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <TeamMemberForm
              action={action}
              submitLabel="Salvar alterações"
              defaultValues={{
                name: member.name,
                roleTitle: member.roleTitle,
                status: member.status,
                hourBalance: String(member.hourBalance),
              }}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
