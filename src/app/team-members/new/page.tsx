import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { TeamMemberForm } from "../_components/TeamMemberForm";
import { createTeamMemberAction } from "../actions";

export default async function NewTeamMemberPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  return (
    <AppShell
      title="Nova pessoa"
      description="Cadastre um membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/team-members">Voltar</Link></Button>}
    >
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Dados da pessoa</CardTitle>
          <CardDescription>Preencha nome, função e status.</CardDescription>
        </CardHeader>
        <CardContent>
          <TeamMemberForm action={createTeamMemberAction} submitLabel="Criar pessoa" />
        </CardContent>
      </Card>
    </AppShell>
  );
}
