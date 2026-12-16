"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface Exam {
  id: string;
  title: string;
  examDate: string | null;
}

function daysUntil(dateStr: string): number {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 86400000));
}

export default function ParcoursRedirect() {
  const router = useRouter();

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((exams: Exam[]) => {
        const active = exams.filter((e) => e.id);
        if (active.length === 0) {
          router.replace("/controles/nouveau");
          return;
        }
        const sorted = [...active].sort((a, b) => {
          const da = a.examDate ? daysUntil(a.examDate) : Number.MAX_SAFE_INTEGER;
          const db = b.examDate ? daysUntil(b.examDate) : Number.MAX_SAFE_INTEGER;
          return da - db;
        });
        router.replace(`/parcours/${sorted[0].id}`);
      })
      .catch(() => router.replace("/controles/nouveau"));
  }, [router]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-light border-t-transparent" />
      <p className="text-sm font-bold text-slate-500">Chargement de ton parcours…</p>
    </div>
  );
}
