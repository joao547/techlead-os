-- Enable UUID generation (used by Prisma defaults and portable SQL inserts)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enums
CREATE TYPE "UserRole" AS ENUM ('TECH_LEAD', 'DEVELOPER');
CREATE TYPE "TeamMemberStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "UnavailabilityType" AS ENUM ('DAY_OFF', 'VACATION');
CREATE TYPE "ActivityStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'BLOCKED', 'DONE');

-- Users
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- Team members
CREATE TABLE "team_members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "role_title" TEXT NOT NULL,
    "status" "TeamMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "team_members_pkey" PRIMARY KEY ("id")
);

-- Member unavailabilities
CREATE TABLE "member_unavailabilities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "team_member_id" UUID NOT NULL,
    "type" "UnavailabilityType" NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "note" TEXT,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_unavailabilities_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_member_unavailabilities_dates" CHECK ("start_date" <= "end_date")
);

-- Activities
CREATE TABLE "activities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "description" TEXT,
    "assignee_member_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" "ActivityStatus" NOT NULL DEFAULT 'PLANNED',
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_activities_dates" CHECK ("start_date" <= "end_date")
);

-- App settings
CREATE TABLE "app_settings" (
    "key" TEXT NOT NULL,
    "value_int" INTEGER,
    "value_text" TEXT,
    "updated_by_user_id" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
);

-- Indexes
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "team_members_user_id_key" ON "team_members"("user_id");
CREATE INDEX "idx_unavailabilities_member_dates" ON "member_unavailabilities"("team_member_id", "start_date", "end_date");
CREATE INDEX "idx_activities_assignee" ON "activities"("assignee_member_id");
CREATE INDEX "idx_activities_status" ON "activities"("status");
CREATE INDEX "idx_activities_dates" ON "activities"("start_date", "end_date");

-- FKs
ALTER TABLE "team_members"
  ADD CONSTRAINT "team_members_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "member_unavailabilities"
  ADD CONSTRAINT "member_unavailabilities_team_member_id_fkey"
  FOREIGN KEY ("team_member_id") REFERENCES "team_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "member_unavailabilities"
  ADD CONSTRAINT "member_unavailabilities_created_by_user_id_fkey"
  FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "activities"
  ADD CONSTRAINT "activities_assignee_member_id_fkey"
  FOREIGN KEY ("assignee_member_id") REFERENCES "team_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "activities"
  ADD CONSTRAINT "activities_created_by_user_id_fkey"
  FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "app_settings"
  ADD CONSTRAINT "app_settings_updated_by_user_id_fkey"
  FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed default config
INSERT INTO "app_settings" ("key", "value_int", "value_text", "updated_at")
VALUES ('availability_risk_days', 3, NULL, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
