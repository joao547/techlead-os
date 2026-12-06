import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { UnavailabilityForm } from "../_components/UnavailabilityForm";
import { createUnavailabilityAction } from "../actions";

export default async function NewUnavailabilityPage() {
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
      title="Nova indisponibilidade"
      description="Cadastre uma folga ou férias para um membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/unavailabilities">Voltar</Link></Button>}
    >
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Dados da indisponibilidade</CardTitle>
          <CardDescription>Informe pessoa, tipo e período.</CardDescription>
        </CardHeader>
        <CardContent>
          <UnavailabilityForm action={createUnavailabilityAction} submitLabel="Criar indisponibilidade" teamMembers={teamMembers} />
        </CardContent>
      </Card>
    </AppShell>
  );
}
