import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const seedEmail = process.env.SEED_TECH_LEAD_EMAIL?.trim().toLowerCase();
  const seedPassword = process.env.SEED_TECH_LEAD_PASSWORD;
  const seedName = process.env.SEED_TECH_LEAD_NAME?.trim() || "Tech Lead";

  await prisma.appSetting.upsert({
    where: { key: "availability_risk_days" },
    update: {},
    create: {
      key: "availability_risk_days",
      valueInt: 3,
    },
  });

  if (!seedEmail || !seedPassword) {
    console.log(
      "[seed] SEED_TECH_LEAD_EMAIL/SEED_TECH_LEAD_PASSWORD not set. Skipping initial Tech Lead user creation.",
    );
    return;
  }

  const passwordHash = await bcrypt.hash(seedPassword, 12);

  await prisma.user.upsert({
    where: { email: seedEmail },
    update: {
      name: seedName,
      role: UserRole.TECH_LEAD,
      isActive: true,
    },
    create: {
      name: seedName,
      email: seedEmail,
      passwordHash,
      role: UserRole.TECH_LEAD,
      isActive: true,
    },
  });

  console.log(`[seed] Tech Lead user ensured for ${seedEmail}`);
}

main()
  .catch((error) => {
    console.error("[seed] Failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
