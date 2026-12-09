import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getServerAuthSession: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    teamMember: { findUnique: vi.fn() },
    dailyEntry: { create: vi.fn(), update: vi.fn() },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createDailyEntryAction, updateDailyEntryAction } from "@/app/daily/actions";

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

const valid = {
  teamMemberId: "11111111-1111-4111-8111-111111111111",
  date: "2026-12-07",
  yesterday: "Fez X",
  today: "Fará Y",
  impediments: "",
  notes: "",
};

describe("daily actions (TECH-004)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getServerAuthSession).mockResolvedValue(techLeadSession as any);
    vi.mocked(prisma.teamMember.findUnique).mockResolvedValue({ id: valid.teamMemberId } as any);
    vi.mocked(prisma.dailyEntry.create).mockResolvedValue({ id: "d1" } as any);
    vi.mocked(prisma.dailyEntry.update).mockResolvedValue({ id: "d1" } as any);
  });

  it("bloqueia DEV na criação", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(devSession as any);
    const res = await createDailyEntryAction({ ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(prisma.dailyEntry.create).not.toHaveBeenCalled();
  });

  it("bloqueia DEV na edição", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(devSession as any);
    const res = await updateDailyEntryAction("d1", { ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(prisma.dailyEntry.update).not.toHaveBeenCalled();
  });

  it("retorna erro amigável para duplicidade (mesma pessoa/dia)", async () => {
    vi.mocked(prisma.dailyEntry.create).mockRejectedValue({ code: "P2002" });
    const res = await createDailyEntryAction({ ok: true }, fd(valid));
    expect(res.ok).toBe(false);
    expect(String(res.message)).toMatch(/Já existe uma daily/i);
  });

  it("rejeita fim de semana", async () => {
    const res = await createDailyEntryAction({ ok: true }, fd({ ...valid, date: "2026-12-12" }));
    expect(res.ok).toBe(false);
    expect(String(res.fieldErrors?.date || res.message)).toMatch(/dia útil/i);
    expect(prisma.dailyEntry.create).not.toHaveBeenCalled();
  });
});
