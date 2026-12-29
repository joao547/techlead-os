import { z } from "zod";

export const NOTE_TITLE_MAX_LENGTH = 120;
export const NOTE_CONTENT_MAX_LENGTH = 10000;
export const NOTE_DERIVED_TITLE_MAX_LENGTH = 60;

export type NoteScope = "mine" | "public";

export function parseNoteScope(value: unknown): NoteScope {
  return value === "public" ? "public" : "mine";
}

export function noteScopeWhere(scope: NoteScope, userId: string) {
  return scope === "public" ? { isPublic: true } : { authorUserId: userId };
}

export const NOTE_LIST_SELECT = {
  id: true,
  title: true,
  content: true,
  isPublic: true,
  createdAt: true,
  updatedAt: true,
  authorUserId: true,
  author: { select: { id: true, name: true } },
} as const;

function parsePublicFlag(value: unknown): boolean {
  if (value === true) return true;
  if (typeof value === "string") {
    const normalized = value.trim();
    return normalized === "true" || normalized === "on" || normalized === "1";
  }
  return false;
}

const titleSchema = z
  .string()
  .trim()
  .max(NOTE_TITLE_MAX_LENGTH, `O título deve ter no máximo ${NOTE_TITLE_MAX_LENGTH} caracteres.`)
  .transform((value) => (value.length === 0 ? null : value));

const contentSchema = z
  .string()
  .trim()
  .min(1, "Informe o conteúdo da anotação.")
  .max(NOTE_CONTENT_MAX_LENGTH, `O conteúdo deve ter no máximo ${NOTE_CONTENT_MAX_LENGTH} caracteres.`);

const noteInputSchema = z.object({
  title: titleSchema,
  content: contentSchema,
  isPublic: z.preprocess((value) => parsePublicFlag(value), z.boolean()),
});

export type NoteInput = z.infer<typeof noteInputSchema>;

export function parseNoteInput(raw: { title?: unknown; content?: unknown; isPublic?: unknown }): NoteInput {
  const source = raw && typeof raw === "object" ? raw : {};
  return noteInputSchema.parse({
    title: typeof source.title === "string" ? source.title : "",
    content: typeof source.content === "string" ? source.content : "",
    isPublic: source.isPublic,
  });
}

export function deriveNoteTitle(title: string | null | undefined, content: string): string {
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  if (trimmedTitle) return trimmedTitle;

  const normalized = (typeof content === "string" ? content : "").trim().replace(/\s+/g, " ");
  if (normalized.length <= NOTE_DERIVED_TITLE_MAX_LENGTH) return normalized;

  return `${normalized.slice(0, NOTE_DERIVED_TITLE_MAX_LENGTH - 1).trimEnd()}…`;
}