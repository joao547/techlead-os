-- TECH-003: impedimentos de atividade (justificativa + resolução)

CREATE TABLE "activity_impediments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "activity_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "resolution" TEXT,
    "is_resolved" BOOLEAN NOT NULL DEFAULT false,
    "created_by_user_id" UUID,
    "resolved_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),

    CONSTRAINT "activity_impediments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_activity_impediments_activity_resolved" ON "activity_impediments"("activity_id", "is_resolved");

ALTER TABLE "activity_impediments"
  ADD CONSTRAINT "activity_impediments_activity_id_fkey"
  FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "activity_impediments"
  ADD CONSTRAINT "activity_impediments_created_by_user_id_fkey"
  FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "activity_impediments"
  ADD CONSTRAINT "activity_impediments_resolved_by_user_id_fkey"
  FOREIGN KEY ("resolved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
