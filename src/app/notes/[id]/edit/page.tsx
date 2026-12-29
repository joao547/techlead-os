import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { updateNoteAction } from "../../actions";
import { DeleteNoteButton } from "../../_components/DeleteNoteButton";
import { NoteForm } from "../../_components/NoteForm";

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ teamId?: string }>;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditNotePage({ params, searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const sp = (await searchParams) ?? {};
  const [{ teamId, teams }, note] = await Promise.all([
    resolveTeamContext(sp),
    prisma.note.findUnique({
      where: { id },
      select: { id: true, authorUserId: true, title: true, content: true, isPublic: true },
    }),
  ]);

  if (!note || note.authorUserId !== session.user.id) notFound();

  const backHref = withTeamContext("/notes", teamId);
  const action = updateNoteAction.bind(null, note.id);

  return (
    <AppShell
      title="Editar anotação"
      description="Atualize o título, o conteúdo ou a visibilidade da anotação."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={
        <>
          <Button asChild variant="outline">
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Voltar
            </Link>
          </Button>
          <DeleteNoteButton noteId={note.id} teamId={teamId} />
        </>
      }
    >
      <div className="mx-auto w-full max-w-3xl">
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="border-b border-outline-variant">
            <CardTitle className="font-display text-[22px] leading-7 tracking-[-0.2px]">Detalhes da anotação</CardTitle>
            <CardDescription>Altere os dados e salve para atualizar a anotação.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 md:p-8">
            <NoteForm
              action={action}
              submitLabel="Salvar alterações"
              teamId={teamId}
              backHref={backHref}
              defaultValues={{
                title: note.title ?? "",
                content: note.content,
                isPublic: note.isPublic,
              }}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}