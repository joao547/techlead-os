import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { createActivityAction } from "../actions";
import { ActivityForm } from "../_components/ActivityForm";

export default async function NewActivityPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const teamMembers = await prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] });

  return (
    <AppShell
      title="Nova atividade"
      description="Defina título, responsável, prazo e observações."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/activities">Voltar</Link></Button>}
    >
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>Cadastrar atividade</CardTitle>
          <CardDescription>O sistema avisará sobre conflitos de indisponibilidade antes de salvar.</CardDescription>
        </CardHeader>
        <CardContent>
          <ActivityForm action={createActivityAction} submitLabel="Criar atividade" teamMembers={teamMembers} />
        </CardContent>
      </Card>
    </AppShell>
  );
}
