import { prisma } from "@/lib/prisma";
import { AislesClient } from "./aisles-client";

export const dynamic = "force-dynamic";

const HOUSEHOLD_ID = "home-household";

export default async function AislesPage() {
  const aisles = await prisma.aisle.findMany({
    where: { householdId: HOUSEHOLD_ID },
    select: {
      id: true,
      name: true,
      _count: { select: { ingredientsDefault: true } },
    },
    orderBy: { sortOrder: "asc" },
  });

  const rows = aisles.map((a) => ({
    id: a.id,
    name: a.name,
    usageCount: a._count.ingredientsDefault,
  }));

  return <AislesClient initialAisles={rows} />;
}
