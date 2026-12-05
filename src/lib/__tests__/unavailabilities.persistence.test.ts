import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { parseUnavailabilityInput, toDateOnlyUtc } from "@/lib/unavailabilities";

const databaseUrl = process.env.DATABASE_URL;
const shouldRun = Boolean(databaseUrl);

describe.runIf(shouldRun)("unavailability persistence (integration)", () => {
  const prisma = new PrismaClient();
  const createdMemberIds: string[] = [];
  const createdUnavailabilityIds: string[] = [];

  afterAll(async () => {
    if (createdUnavailabilityIds.length > 0) {
      await prisma.memberUnavailability.deleteMany({ where: { id: { in: createdUnavailabilityIds } } });
    }
    if (createdMemberIds.length > 0) {
      await prisma.teamMember.deleteMany({ where: { id: { in: createdMemberIds } } });
    }
    await prisma.$disconnect();
  });

  it("creates and updates a member unavailability in the database", async () => {
    const member = await prisma.teamMember.create({
      data: { name: "Pessoa Indisponibilidade BL005", roleTitle: "Dev", status: "ACTIVE" },
    });
    createdMemberIds.push(member.id);

    const input = parseUnavailabilityInput({
      teamMemberId: member.id,
      type: "VACATION",
      startDate: "2026-12-10",
      endDate: "2026-12-12",
      note: "  Viagem  ",
    });

    const created = await prisma.memberUnavailability.create({
      data: {
        teamMemberId: input.teamMemberId,
        type: input.type,
        startDate: toDateOnlyUtc(input.startDate),
        endDate: toDateOnlyUtc(input.endDate),
        note: input.note || null,
      },
    });
    createdUnavailabilityIds.push(created.id);

    expect(created.teamMemberId).toBe(member.id);
    expect(created.note).toBe("Viagem");

    const updated = await prisma.memberUnavailability.update({
      where: { id: created.id },
      data: { type: "DAY_OFF", endDate: toDateOnlyUtc("2026-12-10"), note: null },
    });

    expect(updated.type).toBe("DAY_OFF");
    expect(updated.endDate.toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });
});

describe.runIf(!shouldRun)("unavailability persistence (integration)", () => {
  it.skip("requires DATABASE_URL to run persistence integration test", () => {});
});
