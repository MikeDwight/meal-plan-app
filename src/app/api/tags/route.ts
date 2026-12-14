import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { TAG_COLOR_NAMES, randomTagColor, type TagColor } from "@/lib/tag-colors";

export async function GET(request: NextRequest) {
  try {
    const householdId = request.nextUrl.searchParams.get("householdId");

    if (!householdId) {
      return NextResponse.json(
        { error: "householdId is required" },
        { status: 400 }
      );
    }

    const tags = await prisma.tag.findMany({
      where: { householdId },
      select: {
        id: true,
        name: true,
        color: true,
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return NextResponse.json(tags, { status: 200 });
  } catch (error) {
    console.error("Unexpected error in GET /api/tags:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

const CreateTagSchema = z.object({
  householdId: z.string().min(1),
  name: z.string().min(1),
  color: z.enum(TAG_COLOR_NAMES as [TagColor, ...TagColor[]]).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = CreateTagSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation error" }, { status: 400 });
    }
    const { householdId, name, color } = parsed.data;
    const last = await prisma.tag.findFirst({
      where: { householdId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    const tag = await prisma.tag.upsert({
      where: { householdId_name: { householdId, name } },
      update: {},
      create: { householdId, name, color: color ?? randomTagColor(), sortOrder: (last?.sortOrder ?? 0) + 1 },
      select: { id: true, name: true, color: true },
    });
    return NextResponse.json(tag, { status: 201 });
  } catch (error) {
    console.error("Unexpected error in POST /api/tags:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

const ReorderSchema = z.object({
  householdId: z.string().min(1),
  ids: z.array(z.string().min(1)).min(1),
});

export async function PATCH(request: NextRequest) {
  try {
    const parsed = ReorderSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }
    const { householdId, ids } = parsed.data;

    const existing = await prisma.tag.findMany({ where: { householdId }, select: { id: true } });
    const known = new Set(existing.map((t) => t.id));
    if (ids.length !== known.size || new Set(ids).size !== ids.length || !ids.every((id) => known.has(id))) {
      return NextResponse.json({ error: "La liste des tags a changé, rechargez la page" }, { status: 409 });
    }

    await prisma.$transaction(
      ids.map((id, i) => prisma.tag.update({ where: { id }, data: { sortOrder: i + 1 } }))
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unexpected error in PATCH /api/tags:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
