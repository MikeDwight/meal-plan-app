export const TAG_COLORS = {
  gray: { label: "Gris", bg: "#f1f5f9", text: "#475569", border: "#e2e8f0" },
  brown: { label: "Marron", bg: "#f5ebe0", text: "#7c4a2d", border: "#ead6c3" },
  orange: { label: "Orange", bg: "#ffedd5", text: "#c2410c", border: "#fed7aa" },
  yellow: { label: "Jaune", bg: "#fef9c3", text: "#854d0e", border: "#fef08a" },
  green: { label: "Vert", bg: "#dcfce7", text: "#15803d", border: "#bbf7d0" },
  blue: { label: "Bleu", bg: "#dbeafe", text: "#1d4ed8", border: "#bfdbfe" },
  purple: { label: "Violet", bg: "#ede9fe", text: "#6d28d9", border: "#ddd6fe" },
  pink: { label: "Rose", bg: "#fce7f3", text: "#be185d", border: "#fbcfe8" },
  red: { label: "Rouge", bg: "#fee2e2", text: "#b91c1c", border: "#fecaca" },
} as const;

export type TagColor = keyof typeof TAG_COLORS;

export const TAG_COLOR_NAMES = Object.keys(TAG_COLORS) as TagColor[];

export function getTagStyle(color: string | null | undefined) {
  return TAG_COLORS[(color ?? "gray") as TagColor] ?? TAG_COLORS.gray;
}

export function sortTagNames(names: string[]) {
  return [...names].sort((a, b) => a.localeCompare(b, "fr"));
}

export function randomTagColor(): TagColor {
  const choices = TAG_COLOR_NAMES.filter((c) => c !== "gray");
  return choices[Math.floor(Math.random() * choices.length)];
}
