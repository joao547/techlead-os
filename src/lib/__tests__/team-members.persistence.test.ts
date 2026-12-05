import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { parseTeamMemberInput } from "@/lib/team-members";

const databaseUrl = process.env.DATABASE_URL;
const shouldRun = Boolean(databaseUrl);

describe.runIf(shouldRun)("team member persistence (integration)", () => {
  const prisma = new PrismaClient();
  const createdIds: string[] = [];

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.teamMember.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  });

  it("creates and updates a team member in the database", async () => {
    const input = parseTeamMemberInput({
      name: "  Pessoa   Teste BL004 ",
      roleTitle: "  Desenvolvedor  ",
      status: "ACTIVE",
    });

    const created = await prisma.teamMember.create({ data: input });
    createdIds.push(created.id);

    expect(created.name).toBe("Pessoa Teste BL004");
    expect(created.roleTitle).toBe("Desenvolvedor");
    expect(created.status).toBe("ACTIVE");

    const updated = await prisma.teamMember.update({
      where: { id: created.id },
      data: { status: "INACTIVE", roleTitle: "QA" },
    });

    expect(updated.status).toBe("INACTIVE");
    expect(updated.roleTitle).toBe("QA");
  });
});

describe.runIf(!shouldRun)("team member persistence (integration)", () => {
  it.skip("requires DATABASE_URL to run persistence integration test", () => {});
});
