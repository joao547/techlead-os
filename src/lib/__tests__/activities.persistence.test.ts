import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { parseActivityInput, toDateOnlyUtc } from "@/lib/activities";

const databaseUrl = process.env.DATABASE_URL;
const shouldRun = Boolean(databaseUrl);

describe.runIf(shouldRun)("activity persistence (integration)", () => {
  const prisma = new PrismaClient();
  const createdMemberIds: string[] = [];
  const createdActivityIds: string[] = [];

  afterAll(async () => {
    if (createdActivityIds.length > 0) {
      await prisma.activity.deleteMany({ where: { id: { in: createdActivityIds } } });
    }
    if (createdMemberIds.length > 0) {
      await prisma.teamMember.deleteMany({ where: { id: { in: createdMemberIds } } });
    }
    await prisma.$disconnect();
  });

  it("creates and updates an activity in the database", async () => {
    const member = await prisma.teamMember.create({
      data: { name: "Pessoa Atividade BL006", roleTitle: "Dev", status: "ACTIVE" },
    });
    createdMemberIds.push(member.id);

    const input = parseActivityInput({
      title: "  Implementar   BL-006 ",
      description: "  Criar CRUD  ",
      assigneeMemberId: member.id,
      startDate: "2026-12-10",
      endDate: "2026-12-11",
      status: "PLANNED",
    });

    const created = await prisma.activity.create({
      data: {
        title: input.title,
        description: input.description || null,
        assigneeMemberId: input.assigneeMemberId,
        startDate: toDateOnlyUtc(input.startDate),
        endDate: toDateOnlyUtc(input.endDate),
        status: input.status,
      },
    });
    createdActivityIds.push(created.id);

    expect(created.title).toBe("Implementar BL-006");
    expect(created.assigneeMemberId).toBe(member.id);
    expect(created.status).toBe("PLANNED");

    const updated = await prisma.activity.update({
      where: { id: created.id },
      data: { status: "IN_PROGRESS", description: null },
    });

    expect(updated.status).toBe("IN_PROGRESS");
    expect(updated.description).toBeNull();
  });
});

describe.runIf(!shouldRun)("activity persistence (integration)", () => {
  it.skip("requires DATABASE_URL to run persistence integration test", () => {});
});


