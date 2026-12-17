ALTER TABLE "Student"
  ADD COLUMN IF NOT EXISTS "subject" TEXT,
  ADD COLUMN IF NOT EXISTS "time" TEXT NOT NULL DEFAULT '16:00',
  ADD COLUMN IF NOT EXISTS "days" TEXT NOT NULL DEFAULT '0,1,2,3,4,5,6';

UPDATE "Student" AS s
SET "subject" = COALESCE(s."subject", b."subject"),
    "time" = b."time",
    "days" = b."days"
FROM "Batch" AS b
WHERE s."batchId" = b."id"
  AND s."time" = '16:00'
  AND s."days" = '0,1,2,3,4,5,6';

ALTER TABLE "Attendance" ALTER COLUMN "batchId" DROP NOT NULL;