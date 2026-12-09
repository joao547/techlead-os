import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getServerAuthSession: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("bcryptjs", () => ({ hash: vi.fn(async () => "hashed-password") }));

import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createUserAction, updateUserAction } from "@/app/admin/users/actions";

const techLeadSession = {
  user: { id: "tl-1", name: "TL", email: "tl@example.com", role: "TECH_LEAD" },
  expires: "2099-01-01T00:00:00.000Z",
};
const devSession = {
  user: { id: "dev-1", name: "Dev", email: "dev@example.com", role: "DEVELOPER" },
  expires: "2099-01-01T00:00:00.000Z",
};

function fd(entries: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(entries)) form.set(k, v);
  return form;
}

describe("user access actions (TECH-002)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getServerAuthSession).mockResolvedValue(techLeadSession as any);
    vi.mocked(prisma.user.count).mockResolvedValue(1 as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: "u-2", role: "DEVELOPER", isActive: true } as any);
    vi.mocked(prisma.user.create).mockResolvedValue({ id: "new-user" } as any);
    vi.mocked(prisma.user.update).mockResolvedValue({ id: "u-2" } as any);
  });

  it("nega criação para DEVELOPER", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(devSession as any);
    const res = await createUserAction({ ok: true }, fd({ name: "Ana", email: "ana@example.com", role: "DEVELOPER", password: "12345678", isActive: "true" }));
    expect(res.ok).toBe(false);
    expect(String(res.message)).toMatch(/não autorizado|permiss/i);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("cria usuário com hash de senha e e-mail normalizado", async () => {
    await createUserAction({ ok: true }, fd({ name: " Ana ", email: "ANA@Example.com", role: "DEVELOPER", password: "12345678", isActive: "true" }));
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: "Ana",
        email: "ana@example.com",
        role: "DEVELOPER",
        passwordHash: "hashed-password",
        isActive: true,
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/users");
    expect(redirect).toHaveBeenCalledWith("/admin/users");
  });

  it("retorna erro amigável para e-mail duplicado", async () => {
    vi.mocked(prisma.user.create).mockRejectedValue({ code: "P2002" });
    const res = await createUserAction({ ok: true }, fd({ name: "Ana", email: "ana@example.com", role: "DEVELOPER", password: "12345678", isActive: "true" }));
    expect(res.ok).toBe(false);
    expect(res.fieldErrors?.email).toMatch(/cadastrado/i);
  });

  it("bloqueia auto-rebaixamento/desativação do próprio admin", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: "tl-1", role: "TECH_LEAD", isActive: true } as any);
    const res = await updateUserAction("tl-1", { ok: true }, fd({ name: "TL", email: "tl@example.com", role: "DEVELOPER", password: "", isActive: "true" }));
    expect(res.ok).toBe(false);
    expect(String(res.message)).toMatch(/próprio acesso/i);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("bloqueia remoção do último Tech Lead ativo", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: "tl-2", role: "TECH_LEAD", isActive: true } as any);
    vi.mocked(prisma.user.count).mockResolvedValue(0 as any);
    const res = await updateUserAction("tl-2", { ok: true }, fd({ name: "Outro TL", email: "outro@example.com", role: "DEVELOPER", password: "", isActive: "true" }));
    expect(res.ok).toBe(false);
    expect(String(res.message)).toMatch(/último tech lead/i);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("redefine senha quando informada", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: "u-2", role: "DEVELOPER", isActive: true } as any);
    await updateUserAction("u-2", { ok: true }, fd({ name: "Ana", email: "ana@example.com", role: "DEVELOPER", password: "nova-senha-123", isActive: "true" }));
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u-2" },
      data: {
        name: "Ana",
        email: "ana@example.com",
        role: "DEVELOPER",
        isActive: true,
        passwordHash: "hashed-password",
      },
    });
  });
});
