"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z, ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, getSessionUser } from "@/lib/auth-guards";
import { parseNoteInput } from "@/lib/notes";
import { prisma } from "@/lib/prisma";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type NoteActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"title" | "content" | "isPublic", string>>;
};

const NOTE_NOT_FOUND_MESSAGE = "Anotação não encontrada.";
const NOTE_SAVE_FALLBACK_MESSAGE = "Não foi possível salvar a anotação.";
const NOTE_DELETE_FALLBACK_MESSAGE = "Não foi possível excluir a anotação.";
const noteIdSchema = z.string().uuid();

function parseNoteId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const parsed = noteIdSchema.safeParse(value.trim());
  return parsed.success ? parsed.data : null;
}

function toActionError(error: unknown, fallbackMessage = NOTE_SAVE_FALLBACK_MESSAGE): NoteActionState {
  if (error instanceof ZodError) {
    const fieldErrors: NoteActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "title" || field === "content" || field === "isPublic") {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: fallbackMessage };
}

async function requireUser() {
  const session = await getServerAuthSession();
  return getSessionUser(session);
}

function parseNoteFormData(formData: FormData) {
  return parseNoteInput({
    title: formData.get("title"),
    content: formData.get("content"),
    isPublic: formData.get("isPublic"),
  });
}

function redirectToNotes(formData: FormData): never {
  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/notes");
  redirect(withTeamContext("/notes", teamContext));
}

export async function createNoteAction(
  _prevState: NoteActionState,
  formData: FormData,
): Promise<NoteActionState> {
  try {
    const user = await requireUser();
    const data = parseNoteFormData(formData);

    await prisma.note.create({
      data: {
        authorUserId: user.id,
        title: data.title,
        content: data.content,
        isPublic: data.isPublic,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  redirectToNotes(formData);
}

export async function updateNoteAction(
  noteId: string,
  _prevState: NoteActionState,
  formData: FormData,
): Promise<NoteActionState> {
  try {
    const user = await requireUser();
    const data = parseNoteFormData(formData);

    const id = parseNoteId(noteId);
    if (!id) return { ok: false, message: NOTE_NOT_FOUND_MESSAGE };

    const note = await prisma.note.findUnique({
      where: { id },
      select: { id: true, authorUserId: true },
    });
    if (!note || note.authorUserId !== user.id) {
      return { ok: false, message: NOTE_NOT_FOUND_MESSAGE };
    }

    await prisma.note.update({
      where: { id },
      data: {
        title: data.title,
        content: data.content,
        isPublic: data.isPublic,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  redirectToNotes(formData);
}

export async function deleteNoteAction(
  _prevState: NoteActionState,
  formData: FormData,
): Promise<NoteActionState> {
  try {
    const user = await requireUser();

    const noteId = parseNoteId(formData.get("noteId"));
    if (!noteId) return { ok: false, message: NOTE_NOT_FOUND_MESSAGE };

    const note = await prisma.note.findUnique({
      where: { id: noteId },
      select: { id: true, authorUserId: true },
    });
    if (!note || note.authorUserId !== user.id) {
      return { ok: false, message: NOTE_NOT_FOUND_MESSAGE };
    }

    await prisma.note.delete({ where: { id: noteId } });
  } catch (error) {
    return toActionError(error, NOTE_DELETE_FALLBACK_MESSAGE);
  }

  redirectToNotes(formData);
}