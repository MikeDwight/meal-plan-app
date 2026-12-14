import { NextRequest, NextResponse } from "next/server";
import { unitLabel } from "@/lib/units";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { ShoppingItemRow } from "@/lib/shoppinglist/types";

const PatchSchema = z.object({
  householdId: z.string().min(1, "householdId is required"),
  status: z.enum(["TODO", "DONE"]).optional(),
  quantity: z
    .union([z.number(), z.string()])
    .nullish()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (v === null) return null;
      const n = Number(v);
      if (Number.isNaN(n)) return null;
      return n;
    }),
  unitId: z.string().min(1).nullish(),
  comment: z
    .string()
    .max(200)
    .nullish()
    .transform((v) => (v == null ? v : v.trim() || null)),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parseResult = PatchSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { householdId, status: explicitStatus, quantity, unitId, comment } = parseResult.data;

    const item = await prisma.shoppingItem.findUnique({
      where: { id },
    });

    if (!item) {
      return NextResponse.json(
        { error: `ShoppingItem not found: ${id}` },
        { status: 404 }
      );
    }

    if (item.householdId !== householdId) {
      return NextResponse.json(
        { error: "ShoppingItem does not belong to this household" },
        { status: 403 }
      );
    }

    const isPureToggle = quantity === undefined && unitId === undefined && comment === undefined;
    const newStatus =
      explicitStatus ?? (isPureToggle ? (item.status === "TODO" ? "DONE" : "TODO") : item.status);

    const updateData: Record<string, unknown> = { status: newStatus };
    if (quantity !== undefined) updateData.quantity = quantity;
    if (unitId !== undefined) updateData.unitId = unitId;
    if (comment !== undefined) updateData.comment = comment;

    const updated = await prisma.shoppingItem.update({
      where: { id },
      data: updateData,
      include: {
        unit: { select: { abbr: true, abbrPlural: true } },
        aisle: { select: { name: true, sortOrder: true } },
      },
    });

    const row: ShoppingItemRow = {
      id: updated.id,
      ingredientId: updated.ingredientId,
      label: updated.label,
      comment: updated.comment,
      quantity: updated.quantity,
      unitId: updated.unitId,
      unitAbbr: unitLabel(updated.quantity, updated.unit),
      aisleId: updated.aisleId,
      aisleName: updated.aisle?.name ?? null,
      aisleSortOrder: updated.aisle?.sortOrder ?? null,
      status: updated.status as "TODO" | "DONE",
      source: updated.source as ShoppingItemRow["source"],
      archivedAt: updated.archivedAt?.toISOString() ?? null,
    };

    return NextResponse.json(row, { status: 200 });
  } catch (error) {
    console.error("Unexpected error in PATCH /api/shoppingitem/[id]:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
