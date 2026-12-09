-- TECH-004: daily entries (registro de daily por pessoa/dia)

CREATE TABLE "daily_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "team_member_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "yesterday" TEXT NOT NULL,
    "today" TEXT NOT NULL,
    "impediments" TEXT,
    "notes" TEXT,
    "created_by_user_id" UUID,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_entries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_daily_entries_member_date" ON "daily_entries"("team_member_id", "date");
CREATE INDEX "idx_daily_entries_date" ON "daily_entries"("date");
CREATE INDEX "idx_daily_entries_member_date" ON "daily_entries"("team_member_id", "date");

ALTER TABLE "daily_entries"
  ADD CONSTRAINT "daily_entries_team_member_id_fkey"
  FOREIGN KEY ("team_member_id") REFERENCES "team_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "daily_entries"
  ADD CONSTRAINT "daily_entries_created_by_user_id_fkey"
  FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "daily_entries"
  ADD CONSTRAINT "daily_entries_updated_by_user_id_fkey"
  FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
