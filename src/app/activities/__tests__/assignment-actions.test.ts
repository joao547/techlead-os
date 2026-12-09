import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  getServerAuthSession: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    activity: {
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/availability-service", () => ({
  evaluateActivityAssignmentConflicts: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateActivityAssignmentConflicts } from "@/lib/availability-service";
import { revalidatePath } from "next/cache";
import {
  assignActivityAction,
  previewActivityAssignmentConflictsAction,
} from "@/app/activities/actions";

const techLeadSession = {
  user: {
    id: "user-tl",
    name: "Tech Lead",
    email: "tl@example.com",
    role: "TECH_LEAD",
  },
  expires: "2099-01-01T00:00:00.000Z",
};

const developerSession = {
  user: {
    id: "user-dev",
    name: "Dev",
    email: "dev@example.com",
    role: "DEVELOPER",
  },
  expires: "2099-01-01T00:00:00.000Z",
};

const baseInput = {
  activityId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  assigneeMemberId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  startDate: "2026-12-10",
  endDate: "2026-12-12",
};

const directConflictResult = {
  hasWarnings: true,
  riskDays: 3,
  warnings: [
    {
      type: "DIRECT_CONFLICT" as const,
      unavailabilityId: "uuuuuuuu-uuuu-4uuu-8uuu-uuuuuuuuuuuu",
      unavailabilityType: "VACATION" as const,
      unavailabilityStartDate: "2026-12-11",
      unavailabilityEndDate: "2026-12-15",
      message: "Conflito direto: atividade termina durante férias.",
      assigneeMemberId: baseInput.assigneeMemberId,
      assigneeName: "Ana",
    },
  ],
};

const noConflictResult = {
  hasWarnings: false,
  riskDays: 3,
  warnings: [],
};

describe("activity assignment actions (UI-010)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getServerAuthSession).mockResolvedValue(techLeadSession as any);
    vi.mocked(evaluateActivityAssignmentConflicts).mockResolvedValue(noConflictResult as any);
    vi.mocked(prisma.activity.update).mockResolvedValue({ id: baseInput.activityId } as any);
  });

  it("preview retorna avisos de conflito/risco do motor (servidor) para Tech Lead", async () => {
    vi.mocked(evaluateActivityAssignmentConflicts).mockResolvedValue(directConflictResult as any);

    const result = await previewActivityAssignmentConflictsAction(baseInput);

    expect(result.ok).toBe(true);
    expect(result.requiresConfirmation).toBe(true);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings?.[0].type).toBe("DIRECT_CONFLICT");
    expect(evaluateActivityAssignmentConflicts).toHaveBeenCalledWith({
      assigneeMemberId: baseInput.assigneeMemberId,
      activityStartDate: baseInput.startDate,
      activityEndDate: baseInput.endDate,
      activityId: baseInput.activityId,
    });
    expect(prisma.activity.update).not.toHaveBeenCalled();
  });

  it("preview retorna sem confirmação quando não há conflito", async () => {
    const result = await previewActivityAssignmentConflictsAction(baseInput);

    expect(result.ok).toBe(true);
    expect(result.requiresConfirmation).toBe(false);
    expect(result.warnings).toEqual([]);
    expect(prisma.activity.update).not.toHaveBeenCalled();
  });

  it("não permite atribuir com conflito sem confirmação explícita (não salva)", async () => {
    vi.mocked(evaluateActivityAssignmentConflicts).mockResolvedValue(directConflictResult as any);

    const result = await assignActivityAction({ ...baseInput, confirmWarnings: false });

    expect(result.ok).toBe(false);
    expect(result.requiresConfirmation).toBe(true);
    expect(result.warnings).toHaveLength(1);
    expect(result.message).toMatch(/confirme/i);
    expect(prisma.activity.update).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("permite atribuir com conflito quando confirmação explícita é enviada", async () => {
    vi.mocked(evaluateActivityAssignmentConflicts).mockResolvedValue(directConflictResult as any);

    const result = await assignActivityAction({ ...baseInput, confirmWarnings: true });

    expect(result.ok).toBe(true);
    expect(prisma.activity.update).toHaveBeenCalledTimes(1);
    expect(prisma.activity.update).toHaveBeenCalledWith({
      where: { id: baseInput.activityId },
      data: {
        assigneeMemberId: baseInput.assigneeMemberId,
        startDate: new Date("2026-12-10T00:00:00.000Z"),
        endDate: new Date("2026-12-12T00:00:00.000Z"),
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/activities");
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith(`/activities/${baseInput.activityId}`);
  });

  it("salva atribuição sem conflito normalmente", async () => {
    const result = await assignActivityAction({ ...baseInput, confirmWarnings: false });

    expect(result.ok).toBe(true);
    expect(prisma.activity.update).toHaveBeenCalledTimes(1);
  });

  it("nega preview para usuário DEVELOPER (somente leitura)", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(developerSession as any);

    const result = await previewActivityAssignmentConflictsAction(baseInput);

    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/não autorizado|permiss/i);
    expect(evaluateActivityAssignmentConflicts).not.toHaveBeenCalled();
  });

  it("nega atribuição para usuário DEVELOPER", async () => {
    vi.mocked(getServerAuthSession).mockResolvedValue(developerSession as any);

    const result = await assignActivityAction({ ...baseInput, confirmWarnings: true });

    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/não autorizado|permiss/i);
    expect(prisma.activity.update).not.toHaveBeenCalled();
  });

  it("retorna erro de validação para período inválido (não consulta motor)", async () => {
    const result = await assignActivityAction({
      ...baseInput,
      startDate: "2026-12-13",
      endDate: "2026-12-12",
    });

    expect(result.ok).toBe(false);
    expect(result.fieldErrors?.endDate).toBeTruthy();
    expect(evaluateActivityAssignmentConflicts).not.toHaveBeenCalled();
    expect(prisma.activity.update).not.toHaveBeenCalled();
  });
});
