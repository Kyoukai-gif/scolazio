"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface Q {
  id: string;
  notion: string;
  type: string;
  prompt: string;
  choices: string[];
  pairs?: { left: string; right: string }[];
  difficulty: number;
}

interface ActivityData {
  activity: { id: string; type: string; title: string; status: string; xpValue: number; durationMin: number };
  levelName: string;
  examTitle: string;
  subjectName: string;
  lesson: { notion: string; title: string; content: string } | null;
  timeLimitSec: number | null;
  questions: Q[];
}

interface AnswerResult {
  correct: boolean;
  expected: string;
  explanation: string;
  heartsLost: number;
}

interface CompleteResult {
  xpEarned: number;
  score: number;
  badges: string[];
  progress: number;
  hearts: number;
  xpTotal: number;
  nextActivityId: string | null;
}

const BADGE_NAMES: Record<string, string> = {
  FIRST_ACTIVITY: "🚀 Premier pas",
  PERFECT_QUIZ: "🎯 Sans faute",
  LEVEL_COMPLETE: "🏅 Niveau franchi",
  EXAM_READY: "🏆 Prêt pour le contrôle",
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function ActivityPage() {
  const { activityId } = useParams<{ activityId: string }>();
  const router = useRouter();
  const [data, setData] = useState<ActivityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [given, setGiven] = useState("");
  const [matching, setMatching] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<AnswerResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [result, setResult] = useState<CompleteResult | null>(null);
  const [lessonRead, setLessonRead] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [shake, setShake] = useState(false);
  const startRef = useRef(Date.now());

  const finish = useCallback(
    async (completed: boolean) => {
      setChecking(true);
      try {
        const minutes = Math.max(1, Math.round((Date.now() - startRef.current) / 60000));
        const res = await fetch(`/api/activities/${activityId}/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            completed,
            correctCount,
            total: data?.questions.length ?? 1,
            minutes,
          }),
        });
        if (!res.ok) throw new Error("Erreur d'enregistrement.");
        setResult(await res.json());
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur réseau.");
      } finally {
        setChecking(false);
      }
    },
    [activityId, correctCount, data]
  );

  useEffect(() => {
    fetch(`/api/activities/${activityId}`)
      .then(async (r) => {
        if (!r.ok) {
          const d = await r.json();
          throw new Error(d.error ?? "Activité introuvable.");
        }
        return r.json();
      })
      .then((d: ActivityData) => {
        setData(d);
        const right = d.questions.filter((q) => q.type === "MATCHING");
        const initial: Record<string, string> = {};
        right.forEach((q) => q.pairs?.forEach((p) => (initial[`${q.id}:${p.left}`] = "")));
        setMatching(initial);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Erreur réseau."))
      .finally(() => setLoading(false));
  }, [activityId]);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((s) => setHearts(s.hearts))
      .catch(() => {});
  }, []);

  const isTimed = Boolean(data?.timeLimitSec && data.activity.type === "timed");

  useEffect(() => {
    if (!isTimed || result) return;
    setSecondsLeft(data!.timeLimitSec!);
    const interval = setInterval(() => {
      setSecondsLeft((s) => {
        if (s === null) return s;
        if (s <= 1) {
          clearInterval(interval);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimed, result, data]);

  useEffect(() => {
    if (secondsLeft === 0 && !result && data) {
      finish(true);
    }
  }, [secondsLeft, result, data, finish]);

  const current = data?.questions[qIndex];
  const total = data?.questions.length ?? 0;

  const answerPayload = useMemo(() => {
    if (!current) return null;
    if (current.type === "MATCHING") {
      const pairs = current.pairs?.map((p) => ({ left: p.left, right: matching[`${current.id}:${p.left}`] ?? "" })) ?? [];
      return JSON.stringify(pairs);
    }
    return given;
  }, [current, given, matching]);

  const submit = async (selfVerdict?: boolean) => {
    if (!current || checking) return;
    if (!selfVerdict && current.type !== "OPEN" && current.type !== "MATCHING" && !given.trim()) return;
    if (current.type === "MATCHING" && Object.values(matching).some((v) => !v)) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/activities/${activityId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: current.id,
          given: answerPayload ?? "",
          timeMs: Date.now() - startRef.current,
          selfVerdict,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Erreur de correction.");
      }
      const result: AnswerResult = await res.json();
      setFeedback(result);
      if (result.correct) setCorrectCount((c) => c + 1);
      if (result.heartsLost > 0) {
        setHearts((h) => Math.max(0, h - result.heartsLost));
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setChecking(false);
    }
  };

  const next = () => {
    setFeedback(null);
    setGiven("");
    if (qIndex + 1 < total) {
      setQIndex(qIndex + 1);
    } else {
      finish(true);
    }
  };

  if (loading)
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-light border-t-transparent" />
      </div>
    );

  if (error && !data)
    return (
      <div className="mx-auto max-w-lg px-4 py-10 text-center">
        <p className="font-bold text-rose-600">{error}</p>
        <Link href="/parcours" className="btn-primary mt-4">
          Retour au parcours
        </Link>
      </div>
    );

  if (result) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-4 text-center">
        <div className="animate-pop text-7xl">{result.score === 100 ? "🌟" : result.score >= 60 ? "🎉" : "💪"}</div>
        <h1 className="mt-4 text-3xl font-black">
          {result.score === 100 ? "Parfait !" : result.score >= 60 ? "Bien joué !" : "Continue tes efforts !"}
        </h1>
        <div className="mt-6 w-full animate-slide-up space-y-3">
          <div className="card !py-4">
            <p className="text-sm font-bold text-slate-500">Score</p>
            <p className="text-2xl font-black text-primary">{result.score}%</p>
          </div>
          <div className="card !py-4">
            <p className="text-sm font-bold text-slate-500">XP gagnés</p>
            <p className="text-2xl font-black text-amber-500">+{result.xpEarned} XP</p>
          </div>
          <div className="card !py-4">
            <p className="text-sm font-bold text-slate-500">Progression du parcours</p>
            <div className="progress-track mt-2">
              <div className="progress-fill" style={{ width: `${result.progress}%` }} />
            </div>
            <p className="mt-1 text-xs font-bold text-slate-500">{result.progress}%</p>
          </div>
          {result.badges.map((b) => (
            <div key={b} className="animate-pop rounded-card bg-amber-50 p-3 font-bold text-amber-600">
              Nouveau badge : {BADGE_NAMES[b] ?? b}
            </div>
          ))}
        </div>
        {result.nextActivityId ? (
          <button type="button" onClick={() => router.push(`/activite/${result.nextActivityId}`)} className="btn-primary mt-6">
            Activité suivante →
          </button>
        ) : (
          <p className="mt-6 font-bold text-emerald-600">Toutes les activités sont terminées. Bravo ! 🏆</p>
        )}
        <Link href="/controles" className="btn-secondary mt-3">
          Retour
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const restoreHearts = async () => {
    const res = await fetch("/api/hearts/restore", { method: "POST" });
    if (res.ok) {
      const d = await res.json();
      setHearts(d.hearts);
    }
  };

  const header = (
    <div className="flex items-center justify-between gap-2 px-1">
      <Link href={`/parcours`} className="text-2xl" aria-label="Quitter">
        ✕
      </Link>
      <div className="progress-track flex-1">
        <div className="progress-fill" style={{ width: `${total === 0 ? 0 : (qIndex / total) * 100}%` }} />
      </div>
      <span className="flex items-center gap-1 text-lg font-black text-rose-500">
        {hearts > 0 ? "❤️" : "💔"} {hearts}
      </span>
    </div>
  );

  if (data.activity.type === "lesson" && data.lesson) {
    return (
      <div className={`mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-4 ${shake ? "animate-shake" : ""}`}>
        {header}
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-slate-400">{data.levelName}</p>
        <h1 className="mt-1 text-2xl font-black">{data.lesson.title}</h1>
        <div className="card mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">{data.lesson.content}</div>
        <p className="mt-3 rounded-xl bg-sky-light px-3 py-2 text-xs font-semibold text-sky">
          💡 Lis attentivement : les exercices suivants portent sur ce contenu.
        </p>
        <div className="mt-auto pt-6">
          <button type="button" onClick={() => { setLessonRead(true); finish(true); }} disabled={checking} className="btn-primary">
            {checking ? "Enregistrement..." : "J'ai compris ✓"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-4 ${shake ? "animate-shake" : ""}`}>
      {header}
      {hearts === 0 && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-rose-50 p-3">
          <p className="text-sm font-bold text-rose-600">💔 Plus de vies ! Repose-toi 30 min ou récupère-les maintenant.</p>
          <button type="button" onClick={restoreHearts} className="shrink-0 rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white active:scale-95">
            Récupérer ❤️
          </button>
        </div>
      )}
      {isTimed && secondsLeft !== null && (
        <div className={`mt-2 text-center text-sm font-black ${secondsLeft < 20 ? "text-rose-500" : "text-slate-500"}`}>
          ⏱️ {formatTime(secondsLeft)}
        </div>
      )}
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-slate-400">
        {data.activity.title} · question {qIndex + 1}/{total}
      </p>

      {current && (
        <div className="mt-2">
          <h1 className="text-xl font-black leading-snug">{current.prompt}</h1>

          {current.type === "QCM" && (
            <div className="mt-5 space-y-3">
              {current.choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  disabled={Boolean(feedback) || checking}
                  onClick={() => setGiven(choice)}
                  className={`w-full rounded-2xl border-2 bg-white p-4 text-left text-[15px] font-semibold transition-colors ${
                    feedback
                      ? choice === given
                        ? feedback.correct
                          ? "border-emerald-400 bg-emerald-50"
                          : "border-rose-300 bg-rose-50"
                        : choice === feedback.expected
                          ? "border-emerald-300 bg-emerald-50/50"
                          : "border-slate-100 opacity-60"
                      : given === choice
                        ? "border-primary bg-primary-light/10"
                        : "border-slate-200 active:bg-slate-50"
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
          )}

          {current.type === "TRUE_FALSE" && (
            <div className="mt-5 grid grid-cols-2 gap-3">
              {["Vrai", "Faux"].map((choice) => (
                <button
                  key={choice}
                  type="button"
                  disabled={Boolean(feedback) || checking}
                  onClick={() => setGiven(choice)}
                  className={`rounded-2xl border-2 p-5 text-lg font-black transition-colors ${
                    feedback && given === choice
                      ? feedback.correct
                        ? "border-emerald-400 bg-emerald-50"
                        : "border-rose-300 bg-rose-50"
                      : given === choice
                        ? "border-primary bg-primary-light/10"
                        : "border-slate-200 bg-white active:bg-slate-50"
                  }`}
                >
                  {choice === "Vrai" ? "✔️ Vrai" : "✖️ Faux"}
                </button>
              ))}
            </div>
          )}

          {["SHORT_ANSWER", "CLOZE", "CALCULATION", "DEFINITION"].includes(current.type) && (
            <input
              className={`input mt-5 text-lg ${feedback ? (feedback.correct ? "!border-emerald-400" : "!border-rose-300") : ""}`}
              placeholder="Ta réponse…"
              value={given}
              disabled={Boolean(feedback)}
              onChange={(e) => setGiven(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !feedback && submit()}
              autoFocus
            />
          )}

          {current.type === "MATCHING" && current.pairs && (
            <div className="mt-5 space-y-3">
              {current.pairs.map((p) => {
                const key = `${current.id}:${p.left}`;
                const correctVal = feedback ? p.right : null;
                return (
                  <div key={key} className="rounded-2xl border-2 border-slate-200 bg-white p-3">
                    <p className="font-bold">{p.left}</p>
                    <select
                      className="input mt-2"
                      value={matching[key] ?? ""}
                      disabled={Boolean(feedback)}
                      onChange={(e) => setMatching((m) => ({ ...m, [key]: e.target.value }))}
                    >
                      <option value="">— Associer à… —</option>
                      {current
                        .pairs!.flatMap((x) => x.right)
                        .filter((v, i, arr) => arr.indexOf(v) === i)
                        .map((right) => (
                          <option key={right} value={right}>
                            {right}
                          </option>
                        ))}
                    </select>
                    {feedback && correctVal && matching[key] !== correctVal && (
                      <p className="mt-2 text-sm font-semibold text-emerald-600">→ {correctVal}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {current.type === "OPEN" && (
            <div className="mt-5">
              <textarea
                className="input min-h-32"
                placeholder="Écris ta réponse avec tes mots…"
                value={given}
                onChange={(e) => setGiven(e.target.value)}
              />
              {!feedback && (
                <button type="button" onClick={() => submit(false)} disabled={checking || !given.trim()} className="btn-secondary mt-3">
                  Voir un élément de réponse
                </button>
              )}
              {feedback && (
                <div className="mt-3 rounded-2xl bg-sky-light p-4 text-sm">
                  <p className="font-bold text-sky">Élément de réponse attendu :</p>
                  <p className="mt-1 text-slate-700">{feedback.expected || feedback.explanation}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => submit(true)} className="rounded-xl bg-emerald-500 px-3 py-3 text-sm font-bold text-white">
                      ✓ J'avais ça
                    </button>
                    <button type="button" onClick={() => submit(false)} className="rounded-xl bg-rose-500 px-3 py-3 text-sm font-bold text-white">
                      ✕ Pas exactement
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {feedback && current.type !== "OPEN" && (
            <div
              className={`mt-4 animate-slide-up rounded-2xl p-4 ${
                feedback.correct ? "bg-emerald-50" : "bg-rose-50"
              }`}
            >
              <p className={`font-black ${feedback.correct ? "text-emerald-600" : "text-rose-600"}`}>
                {feedback.correct ? "✓ Bravo, c'est correct !" : "✕ Pas tout à fait…"}
              </p>
              {!feedback.correct && feedback.expected && (
                <p className="mt-1 text-sm font-semibold text-slate-700">Bonne réponse : {feedback.expected}</p>
              )}
              {feedback.explanation && <p className="mt-1 text-sm text-slate-600">{feedback.explanation}</p>}
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-3 text-sm font-bold text-rose-600">{error}</p>}

      <div className="mt-auto pt-6">
        {!feedback && current && !["OPEN", "QCM", "TRUE_FALSE"].includes(current.type) && (
          <button type="button" onClick={() => submit()} disabled={checking} className="btn-primary">
            {checking ? "Correction…" : "Valider"}
          </button>
        )}
        {feedback && current?.type !== "OPEN" && (
          <button type="button" onClick={next} className="btn-primary">
            Continuer →
          </button>
        )}
        {feedback && current?.type === "OPEN" && (
          <button type="button" onClick={next} className="btn-primary">
            Continuer →
          </button>
        )}
      </div>
    </div>
  );
}
