import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { UnavailabilityForm } from "../../_components/UnavailabilityForm";
import { updateUnavailabilityAction } from "../../actions";

type Props = { params: Promise<{ id: string }> };

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditUnavailabilityPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [item, teamMembers] = await Promise.all([
    prisma.memberUnavailability.findUnique({ where: { id } }),
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
  ]);
  if (!item) notFound();

  const action = updateUnavailabilityAction.bind(null, item.id);

  return (
    <AppShell
      title="Editar indisponibilidade"
      description="Atualize o período ou tipo de indisponibilidade."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/unavailabilities">Voltar</Link></Button>}
    >
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Dados da indisponibilidade</CardTitle>
          <CardDescription>Ajuste pessoa, tipo, período ou observação.</CardDescription>
        </CardHeader>
        <CardContent>
          <UnavailabilityForm
            action={action}
            submitLabel="Salvar alterações"
            teamMembers={teamMembers}
            defaultValues={{
              teamMemberId: item.teamMemberId,
              type: item.type,
              startDate: toDateInputValue(item.startDate),
              endDate: toDateInputValue(item.endDate),
              note: item.note ?? "",
            }}
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}
