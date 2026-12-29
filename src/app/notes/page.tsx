import Link from "next/link";
import { redirect } from "next/navigation";
import { Pencil, Plus, StickyNote } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { deriveNoteTitle, NOTE_LIST_SELECT, noteScopeWhere, parseNoteScope, type NoteScope } from "@/lib/notes";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { DeleteNoteButton } from "./_components/DeleteNoteButton";

type Props = {
  searchParams?: Promise<{
    scope?: string;
    teamId?: string;
  }>;
};

function scopeHref(scope: NoteScope, teamId: string | null) {
  return withTeamContext(`/notes?scope=${scope}`, teamId);
}

function formatUpdatedAt(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export default async function NotesPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const sp = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(sp);
  const scope = parseNoteScope(sp.scope);
  const isMineScope = scope === "mine";

  const notes = await prisma.note.findMany({
    where: noteScopeWhere(scope, session.user.id),
    orderBy: { updatedAt: "desc" },
    select: NOTE_LIST_SELECT,
  });

  const newNoteHref = withTeamContext("/notes/new", teamId);

  return (
    <AppShell
      title="Anotações"
      description="Registre anotações pessoais. Ao marcar uma anotação como pública, ela pode ser lida por todos os usuários autenticados."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={
        <Button asChild>
          <Link href={newNoteHref}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova anotação
          </Link>
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        <nav aria-label="Filtro de anotações" className="flex flex-wrap items-center gap-2">
          <Link
            href={scopeHref("mine", teamId)}
            aria-current={isMineScope ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
              isMineScope
                ? "border-outline-variant bg-surface-variant text-on-surface"
                : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            Minhas
          </Link>
          <Link
            href={scopeHref("public", teamId)}
            aria-current={!isMineScope ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
              !isMineScope
                ? "border-outline-variant bg-surface-variant text-on-surface"
                : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            Públicas
          </Link>
        </nav>

        {notes.length === 0 ? (
          <Card className="border-dashed border-outline-variant bg-surface-container-lowest">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface-container-low text-primary">
                <StickyNote className="h-5 w-5" aria-hidden="true" />
              </span>
              {isMineScope ? (
                <>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-on-surface">Você ainda não tem anotações.</p>
                    <p className="text-sm text-on-surface-variant">
                      Crie sua primeira anotação para registrar ideias, decisões ou lembretes.
                    </p>
                  </div>
                  <Button asChild size="sm">
                    <Link href={newNoteHref}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Criar anotação
                    </Link>
                  </Button>
                </>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-on-surface">Nenhuma anotação pública ainda.</p>
                  <p className="text-sm text-on-surface-variant">
                    Quando alguém tornar uma anotação pública, ela aparecerá aqui.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <section
            aria-label={isMineScope ? "Minhas anotações" : "Anotações públicas"}
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {notes.map((note) => {
              const authorName = note.author.name?.trim() || "Usuário";
              const editHref = withTeamContext(`/notes/${note.id}/edit`, teamId);
              return (
                <Card key={note.id} className="flex flex-col border-outline-variant bg-surface-container-lowest">
                  <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                    <CardTitle className="min-w-0 break-words font-display text-[18px] leading-6">
                      {deriveNoteTitle(note.title, note.content)}
                    </CardTitle>
                    {isMineScope ? (
                      <Badge variant={note.isPublic ? "success" : "secondary"} className="shrink-0">
                        {note.isPublic ? "Pública" : "Privada"}
                      </Badge>
                    ) : null}
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4">
                    <div className="whitespace-pre-line break-words text-sm leading-6 text-on-surface">{note.content}</div>
                    <div className="mt-auto space-y-3">
                      {!isMineScope ? (
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-on-surface-variant">
                          <span>
                            Por <span className="font-semibold text-on-surface">{authorName}</span>
                          </span>
                          {note.authorUserId === session.user.id ? <Badge variant="outline">Sua anotação</Badge> : null}
                        </div>
                      ) : null}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/70 pt-3">
                        <span className="text-[12px] text-on-surface-variant">
                          Atualizada em {formatUpdatedAt(note.updatedAt)}
                        </span>
                        {isMineScope ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button asChild variant="outline" size="sm">
                              <Link href={editHref}>
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                Editar
                              </Link>
                            </Button>
                            <DeleteNoteButton noteId={note.id} teamId={teamId} />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        )}
      </div>
    </AppShell>
  );
}