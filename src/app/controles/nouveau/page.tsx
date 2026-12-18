"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

interface Subject {
  id: string;
  name: string;
}

const GENERATION_STEPS = [
  "Analyse des documents…",
  "Extraction du texte…",
  "Identification des notions importantes…",
  "Repérage des définitions, dates et formules…",
  "Création des exercices…",
  "Construction de ton parcours personnalisé…",
];

const GRADES = [15, 16, 17, 18, 19, 20, 21];
const TIMES = [10, 15, 20, 30, 45, 60];

function Wizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState(searchParams.get("subjectId") ?? "");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [courseId, setCourseId] = useState<string | null>(searchParams.get("courseId"));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schoolLevel, setSchoolLevel] = useState("3e");
  const [targetGrade, setTargetGrade] = useState(17);
  const [examDate, setExamDate] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(20);
  const [hardNotions, setHardNotions] = useState("");
  const [lessonText, setLessonText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/subjects")
      .then((r) => r.json())
      .then((list: Subject[]) => {
        setSubjects(list);
        if (!searchParams.get("subjectId") && list.length > 0) setSubjectId(list[0].id);
      })
      .catch(() => {});
  }, [searchParams]);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const accepted: File[] = [];
    for (const f of Array.from(incoming)) {
      const ok = ["image/jpeg", "image/jpg", "image/png", "application/pdf"].includes(f.type);
      if (!ok) {
        setError(`Format non accepté : ${f.name}. Utilisez JPG, PNG ou PDF.`);
        continue;
      }
      if (f.size > 12 * 1024 * 1024) {
        setError(`Fichier trop volumineux (max 12 Mo) : ${f.name}`);
        continue;
      }
      accepted.push(f);
    }
    setFiles((prev) => [...prev, ...accepted]);
  }, []);

  const goStep2 = async () => {
    setError(null);
    if (!title.trim()) {
      setError("Donne un nom à ton cours.");
      return;
    }
    if (!subjectId && !newSubjectName.trim()) {
      setError("Choisis ou crée une matière.");
      return;
    }
    setUploading(true);
    try {
      if (!courseId) {
        const res = await fetch("/api/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subjectId: subjectId || undefined, title: title.trim() }),
        });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.error ?? "Erreur de création du cours.");
        }
        const course = await res.json();
        setCourseId(course.id);
        if (files.length > 0) {
          const form = new FormData();
          files.forEach((f) => form.append("files", f));
          const up = await fetch(`/api/courses/${course.id}/documents`, { method: "POST", body: form });
          if (!up.ok) {
            const d = await up.json();
            throw new Error(d.error ?? "Import des documents impossible.");
          }
        }
      }
      setStep(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setUploading(false);
    }
  };

  const generate = async () => {
    setError(null);
    setGenerating(true);
    setGenStep(0);
    const ticker = setInterval(() => setGenStep((s) => Math.min(s + 1, GENERATION_STEPS.length - 1)), 1500);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          subjectId: subjectId || undefined,
          newSubjectName: subjectId ? undefined : newSubjectName.trim(),
          title: title.trim(),
          schoolLevel,
          targetGrade,
          dailyMinutes,
          examDate: examDate || null,
          hardNotions,
          lessonText,
        }),
      });
      const data = await res.json();
      clearInterval(ticker);
      if (!res.ok) throw new Error(data.error ?? "La génération a échoué.");
      if (data.needsContent) {
        sessionStorage.setItem("scolazio_needs_content", data.message);
      }
      router.push(`/parcours/${data.examId}`);
    } catch (e) {
      clearInterval(ticker);
      setGenerating(false);
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    }
  };

  if (generating) {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-full border-8 border-primary-light/30 border-t-primary" />
          <span className="text-4xl">🧠</span>
        </div>
        <h1 className="mt-6 text-xl font-black">Scolazio prépare ton parcours…</h1>
        <ul className="mt-6 w-full max-w-sm space-y-2 text-left">
          {GENERATION_STEPS.map((s, i) => (
            <li
              key={s}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-all ${
                i < genStep ? "bg-emerald-50 text-emerald-600" : i === genStep ? "bg-primary-light/10 text-primary" : "bg-slate-50 text-slate-400"
              }`}
            >
              <span>{i < genStep ? "✓" : i === genStep ? "…" : "○"}</span>
              {s}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="animate-slide-up">
      <Link href="/controles" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-slate-500">
        ← Contrôles
      </Link>

      <div className="mb-5 flex items-center gap-2">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className={`h-2 flex-1 rounded-full ${s <= step ? "bg-primary" : "bg-slate-200"}`} />
        ))}
      </div>

      {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-600">{error}</div>}

      {step === 1 && (
        <div>
          <h1 className="text-2xl font-black">Le cours</h1>
          <label className="mb-1 mt-4 block text-sm font-bold text-slate-600">Nom du cours</label>
          <input className="input mb-4" placeholder="Ex. Le théorème de Pythagore" value={title} onChange={(e) => setTitle(e.target.value)} />

          <label className="mb-1 block text-sm font-bold text-slate-600">Matière</label>
          {subjects.length > 0 && (
            <select className="input mb-2" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">— Nouvelle matière… —</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          {!subjectId && (
            <input className="input mb-4" placeholder="Nom de la nouvelle matière" value={newSubjectName} onChange={(e) => setNewSubjectName(e.target.value)} />
          )}

          <label className="mb-1 block text-sm font-bold text-slate-600">Documents du cours (photos ou PDF)</label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              addFiles(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${dragOver ? "border-primary bg-primary-light/10" : "border-slate-200 bg-white"}`}
          >
            <p className="text-3xl">📸</p>
            <p className="mt-2 text-sm font-semibold text-slate-600">Glisse tes photos ou PDF ici</p>
            <p className="text-xs text-slate-400">JPG, PNG ou PDF · 12 Mo max par fichier</p>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" onClick={() => fileInput.current?.click()} className="btn-secondary !py-3">
                📁 Importer des fichiers
              </button>
              <button type="button" onClick={() => cameraInput.current?.click()} className="btn-secondary !py-3">
                📷 Prendre une photo
              </button>
            </div>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,application/pdf" multiple className="hidden" onChange={(e) => e.target.files && addFiles(e.target.files)} />
            <input ref={cameraInput} type="file" accept="image/jpeg,image/png" capture="environment" className="hidden" onChange={(e) => e.target.files && addFiles(e.target.files)} />
          </div>
          {files.length > 0 && (
            <ul className="mt-3 space-y-2">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-sm">
                  <span className="truncate">
                    {f.type === "application/pdf" ? "📄" : "🖼️"} {f.name}
                  </span>
                  <button type="button" aria-label={`Retirer ${f.name}`} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-500">
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button type="button" onClick={goStep2} disabled={uploading} className="btn-primary mt-6">
            {uploading ? "Import en cours…" : "Continuer →"}
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <h1 className="text-2xl font-black">Les objectifs</h1>
          <label className="mb-1 mt-4 block text-sm font-bold text-slate-600">Niveau scolaire</label>
          <select className="input mb-4" value={schoolLevel} onChange={(e) => setSchoolLevel(e.target.value)}>
            {["6e", "5e", "4e", "3e", "2de", "1re", "Terminale"].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <label className="mb-1 block text-sm font-bold text-slate-600">Date du contrôle</label>
          <input type="date" className="input mb-4" value={examDate} onChange={(e) => setExamDate(e.target.value)} />

          <label className="mb-2 block text-sm font-bold text-slate-600">Note souhaitée</label>
          <div className="mb-4 grid grid-cols-4 gap-2">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setTargetGrade(g)}
                className={`rounded-xl border-2 py-3 text-sm font-black transition-colors ${
                  targetGrade === g ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {g === 21 ? "20++" : `${g}/20`}
              </button>
            ))}
          </div>
          <p className="mb-6 rounded-xl bg-sky-light p-3 text-xs font-semibold text-sky">
            {targetGrade <= 17
              ? "Parcours solide : l'essentiel du cours bien maîtrisé."
              : targetGrade <= 19
                ? "Parcours exigeant : exercices plus difficiles et questions ouvertes."
                : targetGrade === 20
                  ? "Parcours intense : maîtrise complète du cours."
                  : "Parcours expert : maîtrise approfondie et questions difficiles."}
          </p>

          <button type="button" onClick={() => setStep(3)} className="btn-primary">
            Continuer →
          </button>
          <button type="button" onClick={() => setStep(1)} className="btn-secondary mt-3">
            ← Retour
          </button>
        </div>
      )}

      {step === 3 && (
        <div>
          <h1 className="text-2xl font-black">Le temps de révision</h1>
          <label className="mb-2 mt-4 block text-sm font-bold text-slate-600">Temps de travail par jour</label>
          <div className="mb-5 grid grid-cols-3 gap-2">
            {TIMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setDailyMinutes(t)}
                className={`rounded-xl border-2 py-3 text-sm font-black transition-colors ${
                  dailyMinutes === t ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {t} min
              </button>
            ))}
          </div>

          <label className="mb-1 block text-sm font-bold text-slate-600">
            Y a-t-il des notions que tu trouves particulièrement difficiles ? <span className="font-normal text-slate-400">(facultatif)</span>
          </label>
          <textarea className="input min-h-20" placeholder="Ex. les équations du second degré, la question sur la Révolution…" value={hardNotions} onChange={(e) => setHardNotions(e.target.value)} />

          <button type="button" onClick={() => setStep(4)} className="btn-primary mt-6">
            Continuer →
          </button>
          <button type="button" onClick={() => setStep(2)} className="btn-secondary mt-3">
            ← Retour
          </button>
        </div>
      )}

      {step === 4 && (
        <div>
          <h1 className="text-2xl font-black">Générer le parcours</h1>
          <div className="card mt-4">
            <p className="font-bold">{title}</p>
            <p className="mt-1 text-sm text-slate-500">
              {files.length} document{files.length > 1 ? "s" : ""} · {targetGrade === 21 ? "20++" : `${targetGrade}/20`} · {dailyMinutes} min/jour
              {examDate && ` · contrôle le ${new Date(examDate).toLocaleDateString("fr-FR")}`}
            </p>
          </div>

          <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm">
            <p className="font-bold text-amber-700">⚙️ Moteur d'analyse</p>
            <p className="mt-1 text-slate-600">
              Si la clé <b>MISTRAL_API_KEY</b> est configurée, tes photos et PDF sont analysés automatiquement par l'IA.
              Sinon, colle le texte de ton cours ci-dessous : le générateur local créera tes exercices à partir de ce contenu exact.
            </p>
          </div>

          <label className="mb-1 mt-4 block text-sm font-bold text-slate-600">
            Texte du cours <span className="font-normal text-slate-400">(utilisé si l'IA n'est pas configurée)</span>
          </label>
          <textarea
            className="input min-h-40"
            placeholder={"Colle ici ton cours, par exemple :\n\nDéfinition : la photosynthèse est le processus…\nEn 1789 : la prise de la Bastille…\nVitesse = distance / temps"}
            value={lessonText}
            onChange={(e) => setLessonText(e.target.value)}
          />

          <button type="button" onClick={generate} disabled={!lessonText.trim() && files.length === 0} className="btn-primary mt-6">
            🚀 Générer mon parcours
          </button>
          {files.length > 0 && !lessonText.trim() && (
            <p className="mt-2 text-center text-xs font-semibold text-slate-400">
              Sans texte collé ni clé IA, l'analyse des fichiers seuls n'est pas possible.
            </p>
          )}
          <button type="button" onClick={() => setStep(3)} className="btn-secondary mt-3">
            ← Retour
          </button>
        </div>
      )}
    </div>
  );
}

export default function NouveauControlePage() {
  return (
    <Suspense>
      <Wizard />
    </Suspense>
  );
}
