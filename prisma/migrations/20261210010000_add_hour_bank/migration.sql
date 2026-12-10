-- AlterTable
ALTER TABLE "team_members" ADD COLUMN "hour_balance" DECIMAL(7,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "member_unavailabilities" ADD COLUMN "hours_deducted" DECIMAL(6,2);
