-- Add persisted sequential human identifier for activities (TL-<n>)

ALTER TABLE "activities" ADD COLUMN "activity_number" INTEGER;

WITH ordered AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "created_at" ASC, "id" ASC) AS rn
  FROM "activities"
)
UPDATE "activities" a
SET "activity_number" = ordered.rn
FROM ordered
WHERE a."id" = ordered."id";

CREATE SEQUENCE "activities_activity_number_seq" AS INTEGER;

SELECT setval(
  'activities_activity_number_seq',
  GREATEST((SELECT COALESCE(MAX("activity_number"), 0) FROM "activities"), 1),
  (SELECT EXISTS (SELECT 1 FROM "activities" WHERE "activity_number" IS NOT NULL))
);

ALTER TABLE "activities"
  ALTER COLUMN "activity_number" SET NOT NULL,
  ALTER COLUMN "activity_number" SET DEFAULT nextval('activities_activity_number_seq');

ALTER SEQUENCE "activities_activity_number_seq" OWNED BY "activities"."activity_number";

CREATE UNIQUE INDEX "activities_activity_number_key" ON "activities"("activity_number");
