"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TAG_COLORS, TAG_COLOR_NAMES, getTagStyle, randomTagColor, type TagColor } from "@/lib/tag-colors";

const HOUSEHOLD_ID = "home-household";

interface TagRow {
  id: string;
  name: string;
  color: string;
  usageCount: number;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.5rem 0.75rem",
  border: "1px solid rgba(71,235,191,0.3)", borderRadius: "0.5rem",
  fontSize: "0.875rem", background: "#fff", outline: "none", boxSizing: "border-box",
};
const linkBtn: React.CSSProperties = { background: "none", border: "none", fontSize: "0.875rem", cursor: "pointer", padding: 0, display: "flex", alignItems: "center" };

function TagPill({ name, color }: { name: string; color: string }) {
  const { bg, text } = getTagStyle(color);
  return (
    <span style={{ display: "inline-block", padding: "0.2rem 0.625rem", borderRadius: "999px", background: bg, color: text, fontSize: "0.8rem", fontWeight: 600, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
      {name || "…"}
    </span>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (c: TagColor) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      {TAG_COLOR_NAMES.map((c) => (
        <button
          key={c}
          type="button"
          title={TAG_COLORS[c].label}
          aria-label={TAG_COLORS[c].label}
          onClick={() => onChange(c)}
          style={{
            width: "1.75rem", height: "1.75rem", borderRadius: "50%", cursor: "pointer", padding: 0,
            background: TAG_COLORS[c].bg,
            border: `2px solid ${value === c ? TAG_COLORS[c].text : TAG_COLORS[c].border}`,
            boxShadow: value === c ? `0 0 0 2px #fff inset` : "none",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          {value === c && <span className="material-symbols-outlined" style={{ fontSize: "1rem", color: TAG_COLORS[c].text }}>check</span>}
        </button>
      ))}
    </div>
  );
}

export function TagsClient({ initialTags }: { initialTags: TagRow[] }) {
  const router = useRouter();
  const [tags, setTags] = useState<TagRow[]>(initialTags);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<string>("gray");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<TagColor>("green");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const orderBefore = useRef<TagRow[]>([]);

  useEffect(() => { setNewColor(randomTagColor()); }, []);

  function onDragStart(e: React.PointerEvent, id: string) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    orderBefore.current = tags;
    setDragId(id);
    setError(null);
  }

  function onDragMove(e: React.PointerEvent) {
    if (!dragId) return;
    const y = e.clientY;
    setTags((prev) => {
      const from = prev.findIndex((t) => t.id === dragId);
      const to = prev.filter((t) => {
        if (t.id === dragId) return false;
        const r = rowRefs.current.get(t.id)?.getBoundingClientRect();
        return r ? r.top + r.height / 2 < y : false;
      }).length;
      if (from === to) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  async function onDragEnd() {
    if (!dragId) return;
    setDragId(null);
    const before = orderBefore.current;
    if (before.every((t, i) => t.id === tags[i]?.id)) return;
    try {
      const res = await fetch("/api/tags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ householdId: HOUSEHOLD_ID, ids: tags.map((t) => t.id) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? `Erreur ${res.status}`);
        setTags(before);
        return;
      }
      router.refresh();
    } catch {
      setError("Erreur réseau.");
      setTags(before);
    }
  }

  async function handleSave(id: string) {
    if (!editName.trim()) { setError("Le nom est requis."); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/tags/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), color: editColor }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? `Erreur ${res.status}`); return; }
      setTags((prev) => prev.map((t) => (t.id === id ? { ...t, name: data.name, color: data.color } : t)));
      setEditingId(null);
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/tags/${id}`, { method: "DELETE" });
      if (res.status === 204) {
        setTags((prev) => prev.filter((t) => t.id !== id));
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? `Erreur ${res.status}`);
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ householdId: HOUSEHOLD_ID, name, color: newColor }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? `Erreur ${res.status}`); return; }
      setTags((prev) => prev.some((t) => t.id === data.id) ? prev : [...prev, { id: data.id, name: data.name, color: data.color, usageCount: 0 }]);
      setNewName("");
      setNewColor(randomTagColor());
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ paddingBottom: "2rem" }}>
      <div style={{ padding: "2rem 0 1.25rem" }}>
        <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: 700, color: "#0f172a" }}>Tags</h1>
        <p style={{ margin: "0.25rem 0 0", fontSize: "0.8rem", color: "#94a3b8" }}>
          {tags.length} tag{tags.length !== 1 ? "s" : ""} · glisser ⋮⋮ pour changer l&apos;ordre
        </p>
      </div>

      <div style={{ background: "#fff", borderRadius: "0.75rem", padding: "1rem", marginBottom: "1rem", boxShadow: "0 4px 20px -2px rgba(71,235,191,0.1)", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.625rem" }}>
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
            placeholder="Nouveau tag…" style={{ ...inputStyle, padding: "0.625rem 0.875rem" }} />
          <button type="button" onClick={handleCreate} disabled={busy || !newName.trim()}
            style={{ display: "flex", alignItems: "center", gap: "0.375rem", background: "#47ebbf", color: "#0f172a", fontWeight: 700, fontSize: "0.875rem", border: "none", borderRadius: "0.625rem", padding: "0 1rem", cursor: "pointer", opacity: newName.trim() ? 1 : 0.5 }}>
            <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>add</span>
            Ajouter
          </button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <ColorPicker value={newColor} onChange={setNewColor} />
          {newName.trim() && <TagPill name={newName.trim()} color={newColor} />}
        </div>
      </div>

      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "0.5rem", padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.85rem", color: "#b91c1c" }}>
          {error}
        </div>
      )}

      <div style={{ background: "#fff", borderRadius: "0.75rem", overflow: "hidden", boxShadow: "0 4px 20px -2px rgba(71,235,191,0.1)", border: "1px solid rgba(71,235,191,0.08)" }}>
        {tags.length === 0 && (
          <p style={{ textAlign: "center", color: "#94a3b8", padding: "2rem", margin: 0 }}>Aucun tag.</p>
        )}

        {tags.map((tag, idx) => (
          <div key={tag.id}
            ref={(el) => { if (el) rowRefs.current.set(tag.id, el); else rowRefs.current.delete(tag.id); }}
            style={{ padding: "0.875rem 1rem", borderTop: idx > 0 ? "1px solid rgba(71,235,191,0.07)" : "none", background: dragId === tag.id ? "rgba(71,235,191,0.15)" : editingId === tag.id ? "rgba(71,235,191,0.07)" : "#fff", boxShadow: dragId === tag.id ? "0 4px 16px rgba(15,23,42,0.12)" : "none", position: "relative", zIndex: dragId === tag.id ? 1 : 0 }}>
            {editingId === tag.id ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSave(tag.id); if (e.key === "Escape") setEditingId(null); }}
                  style={inputStyle} autoFocus />
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <ColorPicker value={editColor} onChange={setEditColor} />
                  <TagPill name={editName.trim()} color={editColor} />
                </div>
                <div style={{ display: "flex", gap: "1rem" }}>
                  <button type="button" onClick={() => handleSave(tag.id)} disabled={busy} style={{ ...linkBtn, color: "#0f766e", fontWeight: 700 }}>{busy ? "…" : "Sauver"}</button>
                  <button type="button" onClick={() => setEditingId(null)} style={{ ...linkBtn, color: "#94a3b8" }}>Annuler</button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <span
                  className="material-symbols-outlined"
                  aria-label="Déplacer"
                  onPointerDown={(e) => onDragStart(e, tag.id)}
                  onPointerMove={onDragMove}
                  onPointerUp={onDragEnd}
                  onPointerCancel={onDragEnd}
                  style={{ fontSize: "1.25rem", color: dragId === tag.id ? "#0f766e" : "#94a3b8", cursor: dragId ? "grabbing" : "grab", touchAction: "none", userSelect: "none", padding: "0.25rem" }}
                >drag_indicator</span>
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "0.2rem" }}>
                  <TagPill name={tag.name} color={tag.color} />
                  <div style={{ fontSize: "0.75rem", color: tag.usageCount > 0 ? "#64748b" : "#cbd5e1" }}>
                    {tag.usageCount > 0 ? `${tag.usageCount} recette${tag.usageCount > 1 ? "s" : ""}` : "Aucune recette"}
                  </div>
                </div>
                {deletingId === tag.id ? (
                  <>
                    <button type="button" onClick={() => handleDelete(tag.id)} style={{ ...linkBtn, color: "#dc2626", fontWeight: 700, textAlign: "right" }}>
                      {tag.usageCount > 0 ? `Confirmer (retiré de ${tag.usageCount} recette${tag.usageCount > 1 ? "s" : ""})` : "Confirmer"}
                    </button>
                    <button type="button" onClick={() => setDeletingId(null)} style={{ ...linkBtn, color: "#94a3b8" }}>Annuler</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => { setEditingId(tag.id); setEditName(tag.name); setEditColor(tag.color); setError(null); }}
                      style={{ ...linkBtn, color: "#47ebbf", fontWeight: 700 }}>Modifier</button>
                    <button type="button" aria-label="Supprimer" onClick={() => { setDeletingId(tag.id); setError(null); }}
                      style={{ ...linkBtn, color: "#cbd5e1" }}>
                      <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>delete</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
