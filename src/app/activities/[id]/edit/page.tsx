import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { updateActivityAction } from "../../actions";
import { ActivityForm } from "../../_components/ActivityForm";

type Props = { params: Promise<{ id: string }> };

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditActivityPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [activity, teamMembers] = await Promise.all([
    prisma.activity.findUnique({ where: { id } }),
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
  ]);
  if (!activity) notFound();

  const action = updateActivityAction.bind(null, activity.id);

  return (
    <AppShell
      title="Editar atividade"
      description="Atualize responsável, prazo, status e observações."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/activities">Voltar</Link></Button>}
    >
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>{activity.title}</CardTitle>
          <CardDescription>Se houver conflito de agenda, o sistema exibirá um aviso não bloqueante.</CardDescription>
        </CardHeader>
        <CardContent>
          <ActivityForm
            action={action}
            submitLabel="Salvar alterações"
            teamMembers={teamMembers}
            defaultValues={{
              title: activity.title,
              description: activity.description ?? "",
              assigneeMemberId: activity.assigneeMemberId,
              startDate: toDateInputValue(activity.startDate),
              endDate: toDateInputValue(activity.endDate),
              status: activity.status,
            }}
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}
