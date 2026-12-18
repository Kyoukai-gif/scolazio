"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Exam {
  id: string;
  title: string;
  examDate: string | null;
  targetGrade: number;
  dailyMinutes: number;
  status: string;
  subject: { name: string; color: string };
  path: { progress: number; generator: string } | null;
}

function daysUntil(dateStr: string): number {
  return Math.max(0, Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000));
}

export default function ControlesPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Exam | null>(null);
  const [form, setForm] = useState({ title: "", targetGrade: 17, dailyMinutes: 20, examDate: "" });
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/exams");
      if (!res.ok) throw new Error("Erreur de chargement.");
      setExams(await res.json());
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

  const openEdit = (exam: Exam) => {
    setEditing(exam);
    setForm({
      title: exam.title,
      targetGrade: exam.targetGrade,
      dailyMinutes: exam.dailyMinutes,
      examDate: exam.examDate ? exam.examDate.slice(0, 10) : "",
    });
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    await fetch(`/api/exams/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        targetGrade: form.targetGrade,
        dailyMinutes: form.dailyMinutes,
        examDate: form.examDate || null,
      }),
    });
    setSaving(false);
    setEditing(null);
    await load();
  };

  const restart = async (exam: Exam) => {
    if (!window.confirm(`Recommencer le parcours « ${exam.title} » depuis le début ?`)) return;
    await fetch(`/api/exams/${exam.id}/restart`, { method: "POST" });
    await load();
    router.push(`/parcours/${exam.id}`);
  };

  const remove = async (exam: Exam) => {
    setConfirmDelete(null);
    await fetch(`/api/exams/${exam.id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="animate-slide-up">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-black">Contrôles</h1>
      </div>
      <Link href="/controles/nouveau" className="btn-primary mb-5">
        + Ajouter un contrôle
      </Link>

      {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-600">{error}</div>}

      {loading ? (
        <div className="card animate-pulse opacity-50">
          <div className="h-5 w-2/3 rounded bg-slate-200" />
        </div>
      ) : exams.length === 0 ? (
        <div className="card text-center">
          <div className="text-5xl">📝</div>
          <h2 className="mt-3 text-lg font-bold">Aucun contrôle</h2>
          <p className="mt-1 text-sm text-slate-500">
            Crée ton premier contrôle : Scolazio transforme ton cours en parcours de révision.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {exams.map((exam) => {
            const dDay = exam.examDate ? daysUntil(exam.examDate) : null;
            return (
              <li key={exam.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-widest" style={{ color: exam.subject.color }}>
                      {exam.subject.name}
                    </p>
                    <Link href={`/parcours/${exam.id}`} className="block truncate text-lg font-black hover:underline">
                      {exam.title}
                    </Link>
                    <p className="mt-1 flex flex-wrap gap-2 text-xs font-bold text-slate-500">
                      {exam.examDate && <span>📅 {new Date(exam.examDate).toLocaleDateString("fr-FR")} · J-{dDay}</span>}
                      <span>🎯 {exam.targetGrade === 21 ? "20++" : `${exam.targetGrade}/20`}</span>
                      <span>⏱️ {exam.dailyMinutes} min/jour</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" aria-label="Modifier" onClick={() => openEdit(exam)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50">
                      ✏️
                    </button>
                    <button type="button" aria-label="Supprimer" onClick={() => setConfirmDelete(exam)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50">
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="progress-track mt-3">
                  <div className="progress-fill" style={{ width: `${exam.path?.progress ?? 0}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Progression : {exam.path?.progress ?? 0}%</span>
                  {dDay !== null && <span>{dDay === 0 ? "C'est aujourd'hui !" : `${dDay} jour${dDay > 1 ? "s" : ""} de révision restants`}</span>}
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={`/parcours/${exam.id}`} className="flex-1 rounded-xl bg-primary py-2.5 text-center text-sm font-bold text-white active:scale-95">
                    Ouvrir le parcours
                  </Link>
                  <button type="button" onClick={() => restart(exam)} className="rounded-xl border-2 border-slate-200 px-3 text-sm font-bold text-slate-500">
                    ↻
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={() => setEditing(null)}>
          <div className="w-full max-w-md animate-slide-up rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-xl font-black">Modifier le contrôle</h2>
            <label className="mb-1 block text-sm font-bold text-slate-600">Nom</label>
            <input className="input mb-3" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <label className="mb-1 block text-sm font-bold text-slate-600">Date du contrôle</label>
            <input type="date" className="input mb-3" value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} />
            <label className="mb-1 block text-sm font-bold text-slate-600">Note cible : {form.targetGrade === 21 ? "20++" : `${form.targetGrade}/20`}</label>
            <input type="range" min={15} max={21} value={form.targetGrade} onChange={(e) => setForm({ ...form, targetGrade: Number(e.target.value) })} className="mb-3 w-full accent-[#6d28d9]" />
            <label className="mb-1 block text-sm font-bold text-slate-600">Temps quotidien : {form.dailyMinutes} min</label>
            <select className="input mb-5" value={form.dailyMinutes} onChange={(e) => setForm({ ...form, dailyMinutes: Number(e.target.value) })}>
              {[10, 15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
            <button type="button" onClick={saveEdit} disabled={saving} className="btn-primary">
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary mt-3">
              Annuler
            </button>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setConfirmDelete(null)}>
          <div className="w-full max-w-sm animate-pop rounded-3xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl">🗑️</div>
            <h2 className="mt-3 text-lg font-black">Supprimer « {confirmDelete.title} » ?</h2>
            <p className="mt-2 text-sm text-slate-500">Le parcours et la progression associés seront perdus.</p>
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
