"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface Subject {
  id: string;
  name: string;
  color: string;
  icon: string;
  _count?: { courses: number; exams: number };
}

const COLORS = ["#6d28d9", "#3b82f6", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#64748b"];
const ICONS = ["book", "✏️", "🔢", "🌍", "🧪", "🧬", "🗣️", "⚙️", "🎨", "🎼"];

const DEFAULT_SUBJECTS = [
  "Mathématiques",
  "Français",
  "Histoire-Géographie",
  "Anglais",
  "Espagnol",
  "Physique-Chimie",
  "SVT",
  "Technologie",
];

export default function MatieresPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<"closed" | "create" | "edit">("closed");
  const [editing, setEditing] = useState<Subject | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [icon, setIcon] = useState(ICONS[1]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Subject | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/subjects");
      if (!res.ok) throw new Error("Impossible de charger les matières.");
      setSubjects(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setColor(COLORS[0]);
    setIcon(ICONS[1]);
    setModal("create");
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setName(s.name);
    setColor(s.color);
    setIcon(s.icon);
    setModal("edit");
  };

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(modal === "create" ? "/api/subjects" : `/api/subjects/${editing!.id}`, {
        method: modal === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color, icon }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Erreur d'enregistrement.");
      }
      setModal("closed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (s: Subject) => {
    setConfirmDelete(null);
    await fetch(`/api/subjects/${s.id}`, { method: "DELETE" });
    await load();
  };

  const seedDefaults = async () => {
    setSaving(true);
    for (const name of DEFAULT_SUBJECTS) {
      await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, icon: "book" }),
      });
    }
    setSaving(false);
    await load();
  };

  return (
    <div className="animate-slide-up">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-black text-slate-800">Matières</h1>
        <button type="button" onClick={openCreate} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white shadow active:scale-95">
          + Ajouter
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-600">{error}</div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card animate-pulse opacity-50">
              <div className="h-5 w-2/3 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="card mt-8 text-center">
          <div className="text-5xl">📚</div>
          <h2 className="mt-3 text-lg font-bold">Aucune matière</h2>
          <p className="mt-1 text-sm text-slate-500">
            Créez vos matières pour organiser vos cours et vos contrôles.
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-4">
            Créer une matière
          </button>
          <button type="button" onClick={seedDefaults} disabled={saving} className="btn-secondary mt-3">
            {saving ? "Ajout..." : "Ajouter les matières courantes"}
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {subjects.map((s) => (
            <li key={s.id} className="card flex items-center gap-3 !p-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl text-white"
                style={{ backgroundColor: s.color }}
              >
                {ICONS.includes(s.icon) ? s.icon : "book"}
              </span>
              <Link href={`/matieres/${s.id}`} className="min-w-0 flex-1">
                <p className="truncate font-bold">{s.name}</p>
                <p className="text-xs text-slate-500">
                  {s._count?.courses ?? 0} cours · {s._count?.exams ?? 0} contrôles
                </p>
              </Link>
              <button type="button" aria-label={`Modifier ${s.name}`} onClick={() => openEdit(s)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50">
                ✏️
              </button>
              <button type="button" aria-label={`Supprimer ${s.name}`} onClick={() => setConfirmDelete(s)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50">
                🗑️
              </button>
            </li>
          ))}
        </ul>
      )}

      {modal !== "closed" && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={() => setModal("closed")}>
          <div className="w-full max-w-md animate-slide-up rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-xl font-black">{modal === "create" ? "Nouvelle matière" : "Modifier la matière"}</h2>
            <label className="mb-1 block text-sm font-bold text-slate-600">Nom</label>
            <input className="input mb-4" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Mathématiques" autoFocus />
            <label className="mb-2 block text-sm font-bold text-slate-600">Couleur</label>
            <div className="mb-4 flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Couleur ${c}`}
                  onClick={() => setColor(c)}
                  className={`h-9 w-9 rounded-full transition-transform ${color === c ? "scale-110 ring-2 ring-offset-2 ring-slate-400" : ""}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <label className="mb-2 block text-sm font-bold text-slate-600">Icône</label>
            <div className="mb-5 flex flex-wrap gap-2">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`h-9 w-9 rounded-xl text-lg ${icon === ic ? "bg-primary-light/20 ring-2 ring-primary" : "bg-slate-100"}`}
                >
                  {ic === "book" ? "📖" : ic}
                </button>
              ))}
            </div>
            <button type="button" onClick={save} disabled={saving || !name.trim()} className="btn-primary">
              {saving ? "Enregistrement..." : modal === "create" ? "Créer la matière" : "Enregistrer"}
            </button>
            <button type="button" onClick={() => setModal("closed")} className="btn-secondary mt-3">
              Annuler
            </button>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setConfirmDelete(null)}>
          <div className="w-full max-w-sm animate-pop rounded-3xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl">🗑️</div>
            <h2 className="mt-3 text-lg font-black">Supprimer « {confirmDelete.name} » ?</h2>
            <p className="mt-2 text-sm text-slate-500">
              Tous ses cours, documents et contrôles seront définitivement supprimés.
            </p>
            <button type="button" onClick={() => remove(confirmDelete)} className="btn-primary mt-5 !bg-danger !shadow-[0_4px_0_0_#b91c1c]">
              Supprimer
            </button>
            <button type="button" onClick={() => setConfirmDelete(null)} className="btn-secondary mt-3">
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
