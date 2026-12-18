"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface Activity {
  id: string;
  index: number;
  type: string;
  title: string;
  notion: string;
  durationMin: number;
  xpValue: number;
  status: string;
  score: number | null;
}

interface Level {
  id: string;
  index: number;
  name: string;
  theme: string;
  xpReward: number;
  activities: Activity[];
}

interface ExamDetail {
  id: string;
  title: string;
  examDate: string | null;
  targetGrade: number;
  dailyMinutes: number;
  subject: { name: string; color: string };
  course: { id: string; title: string };
  path: { id: string; generator: string; progress: number; levels: Level[] } | null;
}

const THEME_META: Record<string, { color: string; done: string; icon: string }> = {
  understand: { color: "#3b82f6", done: "#22c55e", icon: "💡" },
  memorize: { color: "#8b5cf6", done: "#22c55e", icon: "🧠" },
  practice: { color: "#f59e0b", done: "#22c55e", icon: "🏋️" },
  master: { color: "#ef4444", done: "#22c55e", icon: "⚔️" },
  final: { color: "#10b981", done: "#22c55e", icon: "🏆" },
};

function daysUntil(dateStr: string): number {
  return Math.max(0, Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000));
}

function levelState(level: Level): "done" | "current" | "available" | "locked" {
  const all = level.activities;
  if (all.length > 0 && all.every((a) => a.status === "done")) return "done";
  if (all.some((a) => a.status === "available")) return "current";
  return "locked";
}

export default function ParcoursExamPage() {
  const { examId } = useParams<{ examId: string }>();
  const router = useRouter();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openLevel, setOpenLevel] = useState<Level | null>(null);
  const [needsContent, setNeedsContent] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/exams/${examId}`);
      if (!res.ok) throw new Error("Contrôle introuvable.");
      const data: ExamDetail & { needsContent?: string } = await res.json();
      setExam(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const pending = sessionStorage.getItem("scolazio_needs_content");
    if (pending) {
      setNeedsContent(pending);
      sessionStorage.removeItem("scolazio_needs_content");
    }
  }, []);

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-light border-t-transparent" />
      </div>
    );

  if (error || !exam)
    return (
      <div className="card text-center">
        <p className="font-bold text-rose-600">{error ?? "Erreur"}</p>
        <Link href="/controles" className="btn-primary mt-4">
          Mes contrôles
        </Link>
      </div>
    );

  if (!exam.path) {
    return (
      <div className="card mt-6 text-center">
        <div className="text-5xl">📄</div>
        <h1 className="mt-3 text-xl font-black">{exam.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{needsContent ?? "Aucun contenu de cours n'est encore associé à ce contrôle."}</p>
        <Link href={`/controles/nouveau?courseId=${exam.course.id}`} className="btn-primary mt-5">
          Compléter et générer le parcours
        </Link>
      </div>
    );
  }

  const levels = exam.path.levels;
  const firstAvailable = levels.flatMap((l) => l.activities).find((a) => a.status === "available");
  const dDay = exam.examDate ? daysUntil(exam.examDate) : null;
  const isAI = exam.path.generator === "ai";

  return (
    <div className="animate-slide-up">
      <Link href="/controles" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-slate-500">
        ← Contrôles
      </Link>

      <div className="mb-5 rounded-card bg-gradient-to-br from-primary to-primary-dark p-5 text-white shadow-lg">
        <p className="text-xs font-bold uppercase tracking-widest text-white/70">
          Contrôle de {exam.subject.name}
        </p>
        <h1 className="mt-1 text-2xl font-black leading-tight">{exam.title}</h1>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
          {exam.examDate && (
            <span className="rounded-full bg-white/15 px-3 py-1">
              📅 {new Date(exam.examDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} ·{" "}
              {dDay === 0 ? "Aujourd'hui !" : `J-${dDay}`}
            </span>
          )}
          <span className="rounded-full bg-white/15 px-3 py-1">🎯 {exam.targetGrade === 21 ? "20++" : `${exam.targetGrade}/20`}</span>
          <span className="rounded-full bg-white/15 px-3 py-1">⏱️ {exam.dailyMinutes} min/jour</span>
        </div>
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs font-bold text-white/80">
            <span>Progression</span>
            <span>{exam.path.progress}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-400 transition-all duration-700" style={{ width: `${exam.path.progress}%` }} />
          </div>
        </div>
        {!isAI && (
          <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs text-white/80">
            ⚙️ Parcours généré par le moteur local. Configurez <b>MISTRAL_API_KEY</b> pour activer l'analyse IA des photos et PDF.
          </p>
        )}
      </div>

      {firstAvailable && (
        <button
          type="button"
          onClick={() => router.push(`/activite/${firstAvailable.id}`)}
          className="btn-primary mb-6 animate-bounce-soft"
        >
          ▶ Continuer la révision
        </button>
      )}

      <div className="relative mx-auto flex flex-col items-center pb-4">
        {levels.map((level, i) => {
          const meta = THEME_META[level.theme] ?? THEME_META.understand;
          const state = levelState(level);
          const doneCount = level.activities.filter((a) => a.status === "done").length;
          return (
            <div key={level.id} className="flex w-full flex-col items-center">
              {i > 0 && (
                <div className="h-8 w-1 border-l-4 border-dotted border-slate-300" aria-hidden />
              )}
              <button
                type="button"
                onClick={() => setOpenLevel(level)}
                className={`relative flex h-28 w-28 flex-col items-center justify-center rounded-full text-center shadow-lg transition-transform active:scale-95 ${
                  state === "locked" ? "opacity-50 grayscale" : ""
                } ${state === "current" ? "animate-pulse-ring" : ""}`}
                style={{
                  backgroundColor: state === "done" ? meta.done : meta.color,
                  color: "white",
                }}
                aria-label={`${level.name} : ${state === "locked" ? "verrouillé" : "ouvrir"}`}
              >
                <span className="text-2xl">{state === "done" ? "✓" : state === "locked" ? "🔒" : meta.icon}</span>
                <span className="mt-0.5 px-2 text-[11px] font-black uppercase leading-tight">
                  {level.name.split("— ")[1]}
                </span>
                <span className="text-[10px] font-bold text-white/80">
                  {doneCount}/{level.activities.length} · {level.xpReward} XP
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {openLevel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={() => setOpenLevel(null)}>
          <div className="max-h-[85dvh] w-full max-w-md animate-slide-up overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-xl font-black">{openLevel.name}</h2>
              <button type="button" onClick={() => setOpenLevel(null)} aria-label="Fermer" className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-500">
                ✕
              </button>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              {openLevel.activities.length} activités · durée ≈ {openLevel.activities.reduce((s, a) => s + a.durationMin, 0)} min · {openLevel.xpReward} XP à gagner
            </p>
            <ul className="space-y-2">
              {openLevel.activities.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    disabled={a.status === "locked"}
                    onClick={() => {
                      setOpenLevel(null);
                      router.push(`/activite/${a.id}`);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors ${
                      a.status === "done"
                        ? "border-emerald-200 bg-emerald-50"
                        : a.status === "available"
                          ? "border-primary-light/40 bg-primary-light/5 hover:bg-primary-light/10"
                          : "border-slate-100 bg-slate-50 opacity-60"
                    }`}
                  >
                    <span className="text-2xl">{a.status === "done" ? "✅" : a.status === "locked" ? "🔒" : a.type === "lesson" ? "📖" : a.type === "timed" ? "⏱️" : "🎯"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{a.title}</span>
                      <span className="block text-xs text-slate-500">
                        ≈ {a.durationMin} min · {a.xpValue} XP{a.score !== null ? ` · ${a.score}%` : ""}
                      </span>
                    </span>
                    {a.status === "available" && <span className="font-black text-primary">▶</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
