"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface Document_ {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  status: string;
}

interface Course {
  id: string;
  title: string;
  examDate: string | null;
  rawText: string;
  documents: Document_[];
  exams: { id: string; title: string; examDate: string | null }[];
}

interface SubjectDetail {
  id: string;
  name: string;
  color: string;
  icon: string;
  courses: Course[];
  exams: { id: string; title: string; examDate: string | null; targetGrade: number }[];
}

export default function SubjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [subject, setSubject] = useState<SubjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newCourse, setNewCourse] = useState("");
  const [adding, setAdding] = useState(false);
  const [uploadingCourse, setUploadingCourse] = useState<Course | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/subjects/${id}`);
      if (!res.ok) throw new Error("Matière introuvable.");
      setSubject(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const addCourse = async () => {
    if (!newCourse.trim()) return;
    setAdding(true);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: id, title: newCourse.trim() }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Erreur");
      }
      setNewCourse("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setAdding(false);
    }
  };

  const deleteCourse = async (course: Course) => {
    if (!window.confirm(`Supprimer le cours « ${course.title} » et ses documents ?`)) return;
    await fetch(`/api/courses/${course.id}`, { method: "DELETE" });
    await load();
  };

  const uploadFiles = async (course: Course, files: FileList) => {
    setError(null);
    const form = new FormData();
    Array.from(files).forEach((f) => form.append("files", f));
    const res = await fetch(`/api/courses/${course.id}/documents`, { method: "POST", body: form });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Import impossible.");
    }
    await load();
  };

  const deleteDocument = async (doc: Document_) => {
    await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
    await load();
  };

  if (loading) return <div className="card animate-pulse">Chargement…</div>;
  if (error && !subject)
    return (
      <div className="card text-center">
        <p className="font-bold text-rose-600">{error}</p>
        <Link href="/matieres" className="btn-primary mt-4">
          Retour aux matières
        </Link>
      </div>
    );

  return (
    <div className="animate-slide-up">
      <Link href="/matieres" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-slate-500">
        ← Matières
      </Link>
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl text-white" style={{ backgroundColor: subject!.color }}>
          {subject!.icon === "book" ? "📖" : subject!.icon}
        </span>
        <h1 className="text-2xl font-black">{subject!.name}</h1>
      </div>

      {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-600">{error}</div>}

      <div className="card mb-5">
        <h2 className="mb-3 font-bold">Ajouter un cours</h2>
        <div className="flex gap-2">
          <input
            className="input"
            placeholder="Titre du cours (ex. Théorème de Pythagore)"
            value={newCourse}
            onChange={(e) => setNewCourse(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCourse()}
          />
          <button type="button" onClick={addCourse} disabled={adding || !newCourse.trim()} className="rounded-xl bg-primary px-4 font-bold text-white disabled:opacity-40">
            +
          </button>
        </div>
      </div>

      {subject!.courses.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">
          Aucun cours pour l'instant. Ajoutez votre premier cours ci-dessus.
        </div>
      ) : (
        <ul className="space-y-3">
          {subject!.courses.map((course) => (
            <li key={course.id} className="card">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">{course.title}</p>
                  <p className="text-xs text-slate-500">
                    {course.documents.length} document{course.documents.length > 1 ? "s" : ""}
                    {course.exams.length > 0 && ` · ${course.exams.length} contrôle${course.exams.length > 1 ? "s" : ""}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" aria-label="Ajouter des documents" onClick={() => setUploadingCourse(course)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50">
                    📎
                  </button>
                  <button type="button" aria-label="Supprimer le cours" onClick={() => deleteCourse(course)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50">
                    🗑️
                  </button>
                </div>
              </div>

              {course.documents.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {course.documents.map((doc) => (
                    <span key={doc.id} className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                      {doc.mimeType === "application/pdf" ? "📄" : "🖼️"}
                      <a href={`/api/documents/${doc.id}/file`} target="_blank" rel="noreferrer" className="max-w-36 truncate hover:underline">
                        {doc.fileName}
                      </a>
                      <button type="button" aria-label={`Supprimer ${doc.fileName}`} onClick={() => deleteDocument(doc)} className="text-slate-400 hover:text-rose-500">
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {course.exams.length > 0 && (
                <div className="mt-3 space-y-1">
                  {course.exams.map((ex) => (
                    <Link key={ex.id} href={`/parcours/${ex.id}`} className="block rounded-xl bg-primary-light/10 px-3 py-2 text-sm font-bold text-primary">
                      🧭 Parcours : {ex.title} →
                    </Link>
                  ))}
                </div>
              )}
              <Link
                href={`/controles/nouveau?courseId=${course.id}&subjectId=${subject!.id}`}
                className="mt-3 block rounded-xl border-2 border-dashed border-primary-light/50 px-3 py-2 text-center text-sm font-bold text-primary"
              >
                + Créer un contrôle pour ce cours
              </Link>
            </li>
          ))}
        </ul>
      )}

      {uploadingCourse && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={() => setUploadingCourse(null)}>
          <div className="w-full max-w-md animate-slide-up rounded-t-3xl bg-white p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-1 text-xl font-black">Documents du cours</h2>
            <p className="mb-4 text-sm text-slate-500">Photos ou PDF — formats JPG, PNG et PDF, 12 Mo max.</p>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && uploadingCourse) uploadFiles(uploadingCourse, e.target.files);
                e.target.value = "";
              }}
            />
            <button type="button" onClick={() => fileInput.current?.click()} className="btn-primary">
              📁 Choisir des fichiers
            </button>
            <button type="button" onClick={() => setUploadingCourse(null)} className="btn-secondary mt-3">
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
