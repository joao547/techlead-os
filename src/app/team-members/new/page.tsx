import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, UserRoundPlus } from "lucide-react";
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
      title="Cadastrar membro"
      description="Adicione uma pessoa ao time para planejar atividades e férias."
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
                <UserRoundPlus className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.25px]">Dados do membro</CardTitle>
                <CardDescription className="mt-1 text-[14px] leading-5">Preencha nome, função e status para cadastrar no time.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <TeamMemberForm action={createTeamMemberAction} submitLabel="Salvar membro" />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

