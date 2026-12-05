import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { AVAILABILITY_RISK_DAYS_KEY } from "@/lib/validators";

const databaseUrl = process.env.DATABASE_URL;
const shouldRun = Boolean(databaseUrl);

describe.runIf(shouldRun)("availability risk days setting persistence (integration)", () => {
  const prisma = new PrismaClient();

  afterAll(async () => {
    await prisma.appSetting.upsert({
      where: { key: AVAILABILITY_RISK_DAYS_KEY },
      update: { valueInt: 3 },
      create: { key: AVAILABILITY_RISK_DAYS_KEY, valueInt: 3 },
    });
    await prisma.$disconnect();
  });

  it("updates and reads availability_risk_days", async () => {
    await prisma.appSetting.upsert({
      where: { key: AVAILABILITY_RISK_DAYS_KEY },
      update: { valueInt: 5 },
      create: { key: AVAILABILITY_RISK_DAYS_KEY, valueInt: 5 },
    });

    const updated = await prisma.appSetting.findUnique({
      where: { key: AVAILABILITY_RISK_DAYS_KEY },
    });
    expect(updated?.valueInt).toBe(5);

    await prisma.appSetting.upsert({
      where: { key: AVAILABILITY_RISK_DAYS_KEY },
      update: { valueInt: 0 },
      create: { key: AVAILABILITY_RISK_DAYS_KEY, valueInt: 0 },
    });

    const updatedZero = await prisma.appSetting.findUnique({
      where: { key: AVAILABILITY_RISK_DAYS_KEY },
    });
    expect(updatedZero?.valueInt).toBe(0);
  });
});

describe.runIf(!shouldRun)("availability risk days setting persistence (integration)", () => {
  it.skip("requires DATABASE_URL to run persistence integration test", () => {});
});
