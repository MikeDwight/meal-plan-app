"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getTagStyle } from "@/lib/tag-colors";

const TagColorsContext = createContext<Record<string, string>>({});

export function TagColorsProvider({ colors: initial, children }: { colors: Record<string, string>; children: React.ReactNode }) {
  const [colors, setColors] = useState(initial);
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/login") return;
    let cancelled = false;
    fetch("/api/tags?householdId=home-household")
      .then((r) => (r.ok ? r.json() : null))
      .then((tags: { name: string; color: string }[] | null) => {
        if (!cancelled && tags) setColors(Object.fromEntries(tags.map((t) => [t.name, t.color])));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [pathname]);

  return <TagColorsContext.Provider value={colors}>{children}</TagColorsContext.Provider>;
}

export function useTagStyle() {
  const colors = useContext(TagColorsContext);
  return useCallback((name: string, color?: string | null) => getTagStyle(color ?? colors[name]), [colors]);
}
