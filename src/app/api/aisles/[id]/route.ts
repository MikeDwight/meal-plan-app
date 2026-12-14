import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  name: z.string().trim().min(1).optional(),
  move: z.enum(["up", "down"]).optional(),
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

    const aisle = await prisma.aisle.findUnique({ where: { id } });
    if (!aisle) {
      return NextResponse.json({ error: "Rayon introuvable" }, { status: 404 });
    }

    const { name, move } = parsed.data;

    if (name && name !== aisle.name) {
      const conflict = await prisma.aisle.findUnique({
        where: { householdId_name: { householdId: aisle.householdId, name } },
      });
      if (conflict) {
        return NextResponse.json({ error: `Le rayon « ${name} » existe déjà` }, { status: 409 });
      }
      await prisma.aisle.update({ where: { id }, data: { name } });
    }

    if (move) {
      const neighbor = await prisma.aisle.findFirst({
        where: {
          householdId: aisle.householdId,
          sortOrder: move === "up" ? { lt: aisle.sortOrder } : { gt: aisle.sortOrder },
        },
        orderBy: { sortOrder: move === "up" ? "desc" : "asc" },
      });
      if (neighbor) {
        await prisma.$transaction([
          prisma.aisle.update({ where: { id }, data: { sortOrder: -1 } }),
          prisma.aisle.update({ where: { id: neighbor.id }, data: { sortOrder: aisle.sortOrder } }),
          prisma.aisle.update({ where: { id }, data: { sortOrder: neighbor.sortOrder } }),
        ]);
      }
    }

    const aisles = await prisma.aisle.findMany({
      where: { householdId: aisle.householdId },
      select: { id: true, name: true, sortOrder: true },
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json(aisles);
  } catch (error) {
    console.error("Unexpected error in PATCH /api/aisles/[id]:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const aisle = await prisma.aisle.findUnique({ where: { id } });
    if (!aisle) {
      return NextResponse.json({ error: "Rayon introuvable" }, { status: 404 });
    }
    await prisma.aisle.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Unexpected error in DELETE /api/aisles/[id]:", error);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
