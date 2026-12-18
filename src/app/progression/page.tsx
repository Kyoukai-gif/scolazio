"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Mastery {
  id: string;
  notion: string;
  courseId: string;
  level: number;
  score: number;
}

interface ProgressData {
  user: { xpTotal: number; streakCount: number; hearts: number };
  answered: number;
  correct: number;
  accuracy: number;
  errorCount: number;
  minutes: number;
  mastery: { global: number; byNotion: Mastery[] };
  mistakes: { id: string; count: number; notion: string; prompt: string }[];
  badges: { code: string; name?: string; description?: string; emoji?: string }[];
  daily: { date: string; xp: number; answered: number; minutes: number }[];
  exams: { id: string; title: string; subject: string; progress: number }[];
  recentXp: { id: string; amount: number; reason: string; createdAt: string }[];
}

const MASTERY_LABELS = ["Non découverte", "À apprendre", "En cours d'acquisition", "Bien maîtrisée", "Parfaitement maîtrisée"];
const MASTERY_COLORS = ["#e2e8f0", "#fca5a5", "#fbbf24", "#93c5fd", "#22c55e"];
const ALL_BADGES = ["FIRST_ACTIVITY", "PERFECT_QUIZ", "LEVEL_COMPLETE", "STREAK_3", "STREAK_7", "MASTERY_80", "EXAM_READY"];

export default function ProgressionPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [practicing, setPracticing] = useState(false);
  const [practiceQuestions, setPracticeQuestions] = useState<
    { mistakeId: string; question: { id: string; prompt: string; answer: string; explanation: string; choices: string[]; type: string } }[]
  >([]);
  const [pIndex, setPIndex] = useState(0);
  const [pGiven, setPGiven] = useState("");
  const [pFeedback, setPFeedback] = useState<{ correct: boolean; expected: string; explanation: string } | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/progress")
      .then(async (r) => {
        if (!r.ok) throw new Error("Erreur de chargement.");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Erreur réseau."))
      .finally(() => setLoading(false));
  }, []);

  const startPractice = async () => {
    const res = await fetch("/api/mistakes/practice");
    const qs = await res.json();
    if (!Array.isArray(qs) || qs.length === 0) return;
    setPracticeQuestions(qs);
    setPIndex(0);
    setPGiven("");
    setPFeedback(null);
    setPracticing(true);
  };

  const submitPractice = async () => {
    const current = practiceQuestions[pIndex];
    if (!current || pGiven.trim() === "") return;
    const activityRes = await fetch("/api/activities/practice", { method: "HEAD" }).catch(() => null);
    void activityRes;
    const res = await fetch("/api/mistakes/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: current.question.id, given: pGiven }),
    });
    if (res.ok) {
      setPFeedback(await res.json());
    }
  };

  if (loading)
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card animate-pulse opacity-50">
            <div className="h-5 w-2/3 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    );

  if (error) return <div className="card font-bold text-rose-600">{error}</div>;
  if (!data) return null;

  const maxDailyXp = Math.max(10, ...data.daily.map((d) => d.xp));
  const unlockedCodes = new Set(data.badges.map((b) => b.code));

  return (
    <div className="animate-slide-up space-y-5">
      <h1 className="text-2xl font-black">Progression</h1>

      <div className="rounded-card bg-gradient-to-br from-primary to-primary-dark p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-widest text-white/70">Maîtrise globale</p>
        <p className="mt-1 text-4xl font-black">{data.mastery.global}%</p>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-400 transition-all duration-700" style={{ width: `${data.mastery.global}%` }} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-lg font-black">⭐ {data.user.xpTotal}</p>
            <p className="text-[10px] font-bold text-white/70">XP</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-lg font-black">🔥 {data.user.streakCount}</p>
            <p className="text-[10px] font-bold text-white/70">série (jours)</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-lg font-black">⏱️ {data.minutes}</p>
            <p className="text-[10px] font-bold text-white/70">min révisées</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <p className="text-2xl font-black text-primary">{data.answered}</p>
          <p className="text-xs font-bold text-slate-500">questions répondues</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-black text-emerald-600">{data.accuracy}%</p>
          <p className="text-xs font-bold text-slate-500">de bonnes réponses</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-black text-rose-500">{data.errorCount}</p>
          <p className="text-xs font-bold text-slate-500">erreurs enregistrées</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-black text-amber-500">{data.badges.length}</p>
          <p className="text-xs font-bold text-slate-500">badges obtenus</p>
        </div>
      </div>

      {data.daily.length > 0 && (
        <div className="card">
          <h2 className="mb-3 font-bold">XP des 7 derniers jours</h2>
          <div className="flex h-28 items-end gap-2">
            {data.daily.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-amber-400 to-amber-300 transition-all"
                  style={{ height: `${Math.max(4, (d.xp / maxDailyXp) * 80)}px` }}
                  title={`${d.xp} XP le ${d.date}`}
                />
                <span className="text-[9px] font-bold text-slate-400">{d.date.slice(8, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Notions</h2>
        </div>
        {data.mastery.byNotion.length === 0 ? (
          <p className="text-sm text-slate-500">Réponds à des exercices pour voir ta maîtrise par notion.</p>
        ) : (
          <ul className="space-y-3">
            {data.mastery.byNotion.map((m) => (
              <li key={m.id}>
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate font-semibold">{m.notion}</span>
                  <span className="ml-2 shrink-0 text-xs font-bold" style={{ color: MASTERY_COLORS[m.level] === "#e2e8f0" ? "#94a3b8" : MASTERY_COLORS[m.level] }}>
                    {MASTERY_LABELS[m.level]}
                  </span>
                </div>
                <div className="progress-track mt-1 !h-2">
                  <div className="h-full rounded-full transition-all" style={{ width: `${m.score}%`, backgroundColor: MASTERY_COLORS[m.level] }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">🎯 Mes erreurs</h2>
          {data.mistakes.length > 0 && (
            <button type="button" onClick={startPractice} className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white active:scale-95">
              Refaire ({data.mistakes.length})
            </button>
          )}
        </div>
        {data.mistakes.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune erreur récurrente. Continue comme ça !</p>
        ) : (
          <ul className="space-y-2">
            {data.mistakes.map((m) => (
              <li key={m.id} className="rounded-xl bg-rose-50 p-3 text-sm">
                <p className="font-semibold">{m.prompt}</p>
                <p className="mt-1 text-xs font-bold text-rose-500">
                  {m.notion} · ratée {m.count} fois
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2 className="mb-3 font-bold">Badges</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_BADGES.map((code) => {
            const unlocked = unlockedCodes.has(code);
            return (
              <div
                key={code}
                className={`flex w-24 flex-col items-center rounded-xl p-2 text-center ${unlocked ? "bg-amber-50" : "bg-slate-50 opacity-45 grayscale"}`}
                title={code}
              >
                <span className="text-2xl">{unlocked ? data.badges.find((b) => b.code === code)?.emoji ?? "🎖️" : "🔒"}</span>
                <span className="mt-1 text-[10px] font-bold leading-tight">{data.badges.find((b) => b.code === code)?.name ?? code.replaceAll("_", " ")}</span>
              </div>
            );
          })}
        </div>
      </div>

      {practicing && practiceQuestions.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPracticing(false)}>
          <div className="w-full max-w-md animate-pop rounded-3xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            {pIndex >= practiceQuestions.length ? (
              <>
                <div className="text-center text-5xl">🎉</div>
                <h2 className="mt-3 text-center text-xl font-black">Entraînement terminé !</h2>
                <button type="button" onClick={() => { setPracticing(false); router.refresh(); window.location.reload(); }} className="btn-primary mt-5">
                  Terminer
                </button>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Révision ciblée · {pIndex + 1}/{practiceQuestions.length}
                </p>
                <h3 className="mt-1 font-black">{practiceQuestions[pIndex].question.prompt}</h3>
                {practiceQuestions[pIndex].question.choices.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {practiceQuestions[pIndex].question.choices.map((c) => (
                      <button
                        key={c}
                        type="button"
                        disabled={Boolean(pFeedback)}
                        onClick={() => setPGiven(c)}
                        className={`w-full rounded-xl border-2 p-3 text-left text-sm font-semibold ${pGiven === c ? "border-primary bg-primary-light/10" : "border-slate-200"}`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input className="input mt-4" value={pGiven} onChange={(e) => setPGiven(e.target.value)} placeholder="Ta réponse…" />
                )}
                {pFeedback && (
                  <div className={`mt-3 rounded-xl p-3 text-sm ${pFeedback.correct ? "bg-emerald-50" : "bg-rose-50"}`}>
                    <p className={`font-black ${pFeedback.correct ? "text-emerald-600" : "text-rose-600"}`}>
                      {pFeedback.correct ? "✓ Correct !" : `✕ Réponse : ${pFeedback.expected}`}
                    </p>
                    <p className="mt-1 text-slate-600">{pFeedback.explanation}</p>
                  </div>
                )}
                {pFeedback ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPIndex((i) => i + 1);
                      setPGiven("");
                      setPFeedback(null);
                    }}
                    className="btn-primary mt-4"
                  >
                    Suivant →
                  </button>
                ) : (
                  <button type="button" onClick={submitPractice} disabled={!pGiven.trim()} className="btn-primary mt-4">
                    Valider
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
