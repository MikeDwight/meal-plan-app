"use client";

import { useState } from "react";

const HOUSEHOLD_ID = "home-household";

interface TagRow {
  id: string;
  name: string;
  usageCount: number;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.5rem 0.75rem",
  border: "1px solid rgba(71,235,191,0.3)", borderRadius: "0.5rem",
  fontSize: "0.875rem", background: "#fff", outline: "none", boxSizing: "border-box",
};
const linkBtn: React.CSSProperties = { background: "none", border: "none", fontSize: "0.875rem", cursor: "pointer", padding: 0, display: "flex", alignItems: "center" };

export function TagsClient({ initialTags }: { initialTags: TagRow[] }) {
  const [tags, setTags] = useState<TagRow[]>(initialTags);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function applyList(list: { id: string; name: string }[]) {
    setTags((prev) => list.map((a) => ({ id: a.id, name: a.name, usageCount: prev.find((p) => p.id === a.id)?.usageCount ?? 0 })));
  }

  async function patch(id: string, body: object) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/tags/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? `Erreur ${res.status}`); return false; }
      setTags((prev) => prev.map((a) => (a.id === id ? { ...a, name: data.name } : a)).sort((a, b) => a.name.localeCompare(b.name, "fr")));
      return true;
    } catch {
      setError("Erreur réseau.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(id: string) {
    if (!editName.trim()) { setError("Le nom est requis."); return; }
    if (await patch(id, { name: editName.trim() })) setEditingId(null);
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/tags/${id}`, { method: "DELETE" });
      if (res.status === 204) {
        setTags((prev) => prev.filter((a) => a.id !== id));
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
        body: JSON.stringify({ householdId: HOUSEHOLD_ID, name }),
      });
      if (!res.ok) { setError(`Erreur ${res.status}`); return; }
      const list = await fetch(`/api/tags?householdId=${HOUSEHOLD_ID}`).then((r) => r.json());
      applyList(list);
      setNewName("");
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
          {tags.length} tag{tags.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div style={{ display: "flex", gap: "0.625rem", marginBottom: "1rem" }}>
        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
          placeholder="Nouveau tag…" style={{ ...inputStyle, padding: "0.625rem 0.875rem" }} />
        <button type="button" onClick={handleCreate} disabled={busy || !newName.trim()}
          style={{ display: "flex", alignItems: "center", gap: "0.375rem", background: "#47ebbf", color: "#0f172a", fontWeight: 700, fontSize: "0.875rem", border: "none", borderRadius: "0.625rem", padding: "0 1rem", cursor: "pointer", opacity: newName.trim() ? 1 : 0.5 }}>
          <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>add</span>
          Ajouter
        </button>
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
            style={{ display: "flex", gap: "0.75rem", padding: "0.875rem 1.25rem", alignItems: "center", borderTop: idx > 0 ? "1px solid rgba(71,235,191,0.07)" : "none", background: editingId === tag.id ? "rgba(71,235,191,0.07)" : "transparent" }}>
            {editingId === tag.id ? (
              <>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSave(tag.id); if (e.key === "Escape") setEditingId(null); }}
                  style={inputStyle} autoFocus />
                <button type="button" onClick={() => handleSave(tag.id)} disabled={busy} style={{ ...linkBtn, color: "#0f766e", fontWeight: 700 }}>Sauver</button>
                <button type="button" onClick={() => setEditingId(null)} style={{ ...linkBtn, color: "#94a3b8" }}>Annuler</button>
              </>
            ) : (
              <>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: "#1e293b", fontSize: "0.9rem" }}>{tag.name}</div>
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
                    <button type="button" onClick={() => { setEditingId(tag.id); setEditName(tag.name); setError(null); }}
                      style={{ ...linkBtn, color: "#47ebbf", fontWeight: 700 }}>Modifier</button>
                    <button type="button" aria-label="Supprimer" onClick={() => { setDeletingId(tag.id); setError(null); }}
                      style={{ ...linkBtn, color: "#cbd5e1" }}>
                      <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>delete</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
