type QuantityLike = number | string | { toString(): string } | null | undefined;

export function unitLabel(
  quantity: QuantityLike,
  unit: { abbr: string; abbrPlural?: string | null } | null | undefined
): string | null {
  if (!unit) return null;
  const q = quantity == null ? null : Number(quantity.toString());
  return q != null && q >= 2 && unit.abbrPlural ? unit.abbrPlural : unit.abbr;
}
