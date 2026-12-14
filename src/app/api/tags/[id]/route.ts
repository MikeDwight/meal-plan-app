import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  name: z.string().trim().min(1),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const parsed = patchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const tag = await prisma.tag.findUnique({ where: { id } });
    if (!tag) {
      return NextResponse.json({ error: "Tag introuvable" }, { status: 404 });
    }

    const { name } = parsed.data;
    if (name !== tag.name) {
      const conflict = await prisma.tag.findUnique({
        where: { householdId_name: { householdId: tag.householdId, name } },
      });
      if (conflict) {
        return NextResponse.json({ error: `Le tag « ${name} » existe déjà` }, { status: 409 });
      }
    }

    const updated = await prisma.tag.update({
      where: { id },
      data: { name },
      select: { id: true, name: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Unexpected error in PATCH /api/tags/[id]:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tag = await prisma.tag.findUnique({ where: { id } });
    if (!tag) {
      return NextResponse.json({ error: "Tag introuvable" }, { status: 404 });
    }
    await prisma.tag.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Unexpected error in DELETE /api/tags/[id]:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
