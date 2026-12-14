"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { getTagStyle } from "@/lib/tag-colors";

export interface TagMeta { name: string; color: string; }

const TagsContext = createContext<{ colors: Record<string, string> }>({ colors: {} });

export function TagColorsProvider({ tags: initial, children }: { tags: TagMeta[]; children: React.ReactNode }) {
  const [tags, setTags] = useState(initial);
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/login") return;
    let cancelled = false;
    fetch("/api/tags?householdId=home-household")
      .then((r) => (r.ok ? r.json() : null))
      .then((list: TagMeta[] | null) => {
        if (!cancelled && list) setTags(list.map((t) => ({ name: t.name, color: t.color })));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [pathname]);

  const value = useMemo(() => ({
    colors: Object.fromEntries(tags.map((t) => [t.name, t.color])),
  }), [tags]);

  return <TagsContext.Provider value={value}>{children}</TagsContext.Provider>;
}

export function useTagStyle() {
  const { colors } = useContext(TagsContext);
  return useCallback((name: string, color?: string | null) => getTagStyle(color ?? colors[name]), [colors]);
}
