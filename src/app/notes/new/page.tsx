import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { createNoteAction } from "../actions";
import { NoteForm } from "../_components/NoteForm";

type Props = {
  searchParams?: Promise<{ teamId?: string }>;
};

export default async function NewNotePage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const sp = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(sp);
  const backHref = withTeamContext("/notes", teamId);

  return (
    <AppShell
      title="Nova anotação"
      description="Registre uma anotação pessoal. Marque como pública se quiser compartilhá-la com todos os usuários autenticados."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={
        <Button asChild variant="outline">
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-3xl">
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <CardTitle className="font-display text-[22px] leading-7 tracking-[-0.2px]">Detalhes da anotação</CardTitle>
            <CardDescription>O título é opcional; o conteúdo é obrigatório.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
            <NoteForm
              action={createNoteAction}
              submitLabel="Salvar anotação"
              teamId={teamId}
              backHref={backHref}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}