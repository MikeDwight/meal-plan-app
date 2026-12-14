import { prisma } from "@/lib/prisma";
import { TagsClient } from "./tags-client";

export const dynamic = "force-dynamic";

const HOUSEHOLD_ID = "home-household";

export default async function TagsPage() {
  const tags = await prisma.tag.findMany({
    where: { householdId: HOUSEHOLD_ID },
    select: {
      id: true,
      name: true,
      color: true,
      _count: { select: { recipes: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  const rows = tags.map((t) => ({
    id: t.id,
    name: t.name,
    color: t.color,
    usageCount: t._count.recipes,
  }));

  return <TagsClient initialTags={rows} />;
}
