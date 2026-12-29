import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getServerAuthSession: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    note: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createNoteAction, deleteNoteAction, updateNoteAction } from "@/app/notes/actions";

const techLeadSession = {
  user: { id: "tl-1", name: "TL", email: "tl@example.com", role: "TECH_LEAD" },
  expires: "2099-01-01T00:00:00.000Z",
};
const devSession = {
  user: { id: "dev-1", name: "Dev", email: "dev@example.com", role: "DEVELOPER" },
  expires: "2099-01-01T00:00:00.000Z",
};

const TEAM_ID = "11111111-1111-4111-8111-111111111111";
const NOTE_ID = "22222222-2222-4222-8222-222222222222";

function fd(entries: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(entries)) form.set(k, v);
  return form;
}

const valid = {
  title: "Minha nota",
  content: "Conteúdo da anotação",
  isPublic: "on",
};

describe("note actions (FEAT-005)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getServerAuthSession).mockResolvedValue(devSession as any);
    vi.mocked(prisma.note.create).mockResolvedValue({ id: NOTE_ID } as any);
    vi.mocked(prisma.note.findUnique).mockResolvedValue({ id: NOTE_ID, authorUserId: "dev-1" } as any);
    vi.mocked(prisma.note.update).mockResolvedValue({ id: NOTE_ID } as any);
    vi.mocked(prisma.note.delete).mockResolvedValue({ id: NOTE_ID } as any);
  });

  it("permite DEVELOPER criar a própria anotação com authorUserId da sessão", async () => {
    const form = fd({ ...valid, authorUserId: "outro-usuario" });
    await createNoteAction({ ok: true }, form);
    expect(prisma.note.create).toHaveBeenCalledWith({
      data: {
        authorUserId: "dev-1",
        title: "Minha nota",
        content: "Conteúdo da anotação",
        isPublic: true,
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/notes");
    expect(redirect).toHaveBeenCalledWith("/notes");
  });

  it("normaliza título vazio para null e isPublic ausente para false na criação", async () => {
    await createNoteAction({ ok: true }, fd({ title: "  ", content: "  Texto livre  " }));
    expect(prisma.note.create).toHaveBeenCalledWith({
      data: {
        authorUserId: "dev-1",
        title: null,
        content: "Texto livre",
        isPublic: false,
      },
    });
  });

  it("preserva teamId no redirect ao criar", async () => {
    await createNoteAction({ ok: true }, fd({ ...valid, teamId: TEAM_ID }));
    expect(redirect).toHaveBeenCalledWith(`/notes?teamId=${TEAM_ID}`);
  });

  it("rejeita sem sessão e não chama o prisma", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(null);
    const res = await createNoteAction({ ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Não autenticado.");
    expect(prisma.note.create).not.toHaveBeenCalled();
  });

  it("rejeita mutações sem sessão (update/delete) sem chamar o prisma", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(null);
    const updateRes = await updateNoteAction(NOTE_ID, { ok: true }, fd(valid));
    const deleteRes = await deleteNoteAction({ ok: true }, fd({ noteId: NOTE_ID }));
    expect(updateRes.ok).toBe(false);
    expect(deleteRes.ok).toBe(false);
    expect(prisma.note.findUnique).not.toHaveBeenCalled();
    expect(prisma.note.update).not.toHaveBeenCalled();
    expect(prisma.note.delete).not.toHaveBeenCalled();
  });

  it("retorna fieldErrors quando a validação falha", async () => {
    const contentRes = await createNoteAction({ ok: true }, fd({ title: "T", content: "   " }));
    expect(contentRes.ok).toBe(false);
    expect(contentRes.message).toBe("Revise os campos informados.");
    expect(contentRes.fieldErrors?.content).toBe("Informe o conteúdo da anotação.");
    expect(prisma.note.create).not.toHaveBeenCalled();

    const titleRes = await createNoteAction({ ok: true }, fd({ title: "x".repeat(121), content: "ok" }));
    expect(titleRes.ok).toBe(false);
    expect(titleRes.fieldErrors?.title).toBe("O título deve ter no máximo 120 caracteres.");
    expect(prisma.note.create).not.toHaveBeenCalled();
  });

  it("permite edição da própria anotação e alterna public/privada", async () => {
    await updateNoteAction(NOTE_ID, { ok: true }, fd({ ...valid, isPublic: "", teamId: TEAM_ID }));
    expect(prisma.note.findUnique).toHaveBeenCalledWith({
      where: { id: NOTE_ID },
      select: { id: true, authorUserId: true },
    });
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: NOTE_ID },
      data: { title: "Minha nota", content: "Conteúdo da anotação", isPublic: false },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/notes");
    expect(redirect).toHaveBeenCalledWith(`/notes?teamId=${TEAM_ID}`);
  });

  it("bloqueia edição de anotação de terceiro sem atualizar", async () => {
    vi.mocked(prisma.note.findUnique).mockResolvedValue({ id: NOTE_ID, authorUserId: "outro" } as any);
    const res = await updateNoteAction(NOTE_ID, { ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.update).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("TECH_LEAD também não edita anotação pública de terceiro", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(techLeadSession as any);
    vi.mocked(prisma.note.findUnique).mockResolvedValue({ id: NOTE_ID, authorUserId: "outro" } as any);
    const res = await updateNoteAction(NOTE_ID, { ok: true }, fd({ ...valid, isPublic: "on" }));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it("retorna não encontrada quando a anotação não existe na edição", async () => {
    vi.mocked(prisma.note.findUnique).mockResolvedValue(null);
    const res = await updateNoteAction(NOTE_ID, { ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it("rejeita noteId malformado na edição sem consultar o prisma", async () => {
    const res = await updateNoteAction("not-a-uuid", { ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.findUnique).not.toHaveBeenCalled();
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it("permite exclusão da própria anotação preservando teamId", async () => {
    await deleteNoteAction({ ok: true }, fd({ noteId: NOTE_ID, teamId: TEAM_ID }));
    expect(prisma.note.findUnique).toHaveBeenCalledWith({
      where: { id: NOTE_ID },
      select: { id: true, authorUserId: true },
    });
    expect(prisma.note.delete).toHaveBeenCalledWith({ where: { id: NOTE_ID } });
    expect(revalidatePath).toHaveBeenCalledWith("/notes");
    expect(redirect).toHaveBeenCalledWith(`/notes?teamId=${TEAM_ID}`);
  });

  it("bloqueia exclusão de anotação de terceiro sem excluir", async () => {
    vi.mocked(prisma.note.findUnique).mockResolvedValue({ id: NOTE_ID, authorUserId: "outro" } as any);
    const res = await deleteNoteAction({ ok: true }, fd({ noteId: NOTE_ID }));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.delete).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("TECH_LEAD também não exclui anotação de terceiro", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(techLeadSession as any);
    vi.mocked(prisma.note.findUnique).mockResolvedValue({ id: NOTE_ID, authorUserId: "outro" } as any);
    const res = await deleteNoteAction({ ok: true }, fd({ noteId: NOTE_ID }));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.delete).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("retorna erro amigável quando noteId está ausente ou inválido", async () => {
    const missing = await deleteNoteAction({ ok: true }, fd({}));
    expect(missing.ok).toBe(false);
    expect(missing.message).toBe("Anotação não encontrada.");
    expect(prisma.note.findUnique).not.toHaveBeenCalled();

    const blank = await deleteNoteAction({ ok: true }, fd({ noteId: "   " }));
    expect(blank.ok).toBe(false);
    expect(blank.message).toBe("Anotação não encontrada.");
    expect(prisma.note.findUnique).not.toHaveBeenCalled();
  });

  it("rejeita noteId malformado na exclusão sem consultar o prisma", async () => {
    const res = await deleteNoteAction({ ok: true }, fd({ noteId: "not-a-uuid" }));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Anotação não encontrada.");
    expect(prisma.note.findUnique).not.toHaveBeenCalled();
    expect(prisma.note.delete).not.toHaveBeenCalled();
  });

  it("retorna mensagem segura para erro inesperado do banco", async () => {
    vi.mocked(prisma.note.create).mockRejectedValue(new Error("database exploded"));
    const res = await createNoteAction({ ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(res.message).toBe("Não foi possível salvar a anotação.");
    expect(String(res.message)).not.toContain("database exploded");
  });
});