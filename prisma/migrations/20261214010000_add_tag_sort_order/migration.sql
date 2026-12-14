-- AlterTable
ALTER TABLE "Tag" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- Ordre initial : alphabétique
UPDATE "Tag" t SET "sortOrder" = s.rn
FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY "householdId" ORDER BY "name") AS rn FROM "Tag") s
WHERE t.id = s.id;
