-- AlterTable
ALTER TABLE "Tag" ADD COLUMN "color" TEXT NOT NULL DEFAULT 'gray';

-- Couleur stable par tag existant, dérivée du nom
UPDATE "Tag" t SET "color" = (ARRAY['brown','orange','yellow','green','blue','purple','pink','red'])[
  1 + ((SELECT COALESCE(SUM(ascii(c)), 0) FROM regexp_split_to_table(t."name", '') AS c)::int % 8)
];
