import type { CourseStructure, QuestionPayload, QuestionType } from "../types";

/**
 * Générateur local (sans IA) : analyse heuristique du texte du cours collé
 * par l'élève, puis génération d'exercices déterministes à partir du contenu
 * réel du cours. Utilisé quand MISTRAL_API_KEY n'est pas configurée.
 */

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

const CHAPTER_RE = /^(chapitre|partie|chap\.|leçon|module)\b/i;

function isHeading(line: string): boolean {
  if (CHAPTER_RE.test(line)) return true;
  if (/^#{1,4}\s+/.test(line)) return true;
  if (line.length <= 60 && !/[.!?]$/.test(line) && line.split(/\s+/).length <= 8 && /^[A-ZÀ-Ÿ0-9]/.test(line)) return true;
  return false;
}

function stripHeading(line: string): string {
  return line.replace(/^#{1,4}\s+/, "").replace(/^\d+[.)]\s*/, "").trim();
}

function extractDefinitions(lines: string[]): { term: string; definition: string }[] {
  const defs: { term: string; definition: string }[] = [];
  for (const line of lines) {
    const m = line.match(/^(?:•|\*|-)?\s*(.{2,60}?)\s*(?::|=|—|–)\s*(.{15,})$/);
    if (!m || /^\d{4}/.test(m[1]) || /^en\s+\d/i.test(m[1])) continue;
    let term = m[1].trim();
    let definition = m[2].trim();
    if (/^d[ée]finitions?$/i.test(term)) {
      const inner = definition.match(/^(?:l[ae']?s?\s+|un[e]?\s+)?(.{2,60}?)\s+est\s+(.{10,})$/i);
      if (inner) {
        term = inner[1].trim();
        definition = definition.replace(/^(?:l[ae']?s?\s+|un[e]?\s+)?/, "");
      }
    }
    defs.push({ term, definition });
  }
  return defs;
}

function extractDates(lines: string[]): { date: string; event: string }[] {
  const out: { date: string; event: string }[] = [];
  for (const line of lines) {
    const m = line.match(/(?:^|\s)((?:\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4})|(?:\d{4})|(?:[XIVxvi]{3,4}\w*(?:\s+siècle)?))\s*(?::|—|–|-|,)?\s*(.{10,})/i);
    if (m) out.push({ date: m[1].trim(), event: m[2].replace(/[.;]$/, "").trim() });
  }
  return out;
}

function extractFormulas(lines: string[]): { name: string; formula: string }[] {
  const out: { name: string; formula: string }[] = [];
  for (const line of lines) {
    const m = line.match(/^(.{2,50}?)\s*(?::|=)\s*((?:[A-Za-zÀ-ÿ0-9()\[\]{}^*/+\-.·×÷≤≥<>]|\s|=){3,60})$/);
    if (m && /[=^*/+×÷·]|v=|d=|t=|p=|m=|f=|E=|Q=|n=|V=/.test(m[2]) && m[2].length <= 60 && /[a-zA-Z0-9]/.test(m[2])) {
      out.push({ name: m[1].trim(), formula: m[2].trim() });
    }
  }
  return out;
}

function sentences(text: string): string[] {
  return text
    .replace(/\r?\n/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 300);
}

export function parseCourseText(
  rawText: string,
  title: string,
  subject: string,
  schoolLevel: string
): CourseStructure {
  const lines = splitLines(rawText);
  const structure: CourseStructure = {
    title,
    subject,
    schoolLevel,
    chapters: [],
  };
  if (lines.length === 0) return structure;

  let current: CourseStructure["chapters"][number] | null = null;
  let currentNotion: NonNullable<CourseStructure["chapters"][number]["notions"]>[number] | null = null;

  const pushNotion = () => {
    if (current && currentNotion) current.notions.push(currentNotion);
  };
  const ensureChapter = () => {
    if (!current) {
      current = { title: "Cours", notions: [] };
      structure.chapters.push(current);
    }
    return current;
  };

  const newNotion = (name: string): CourseStructure["chapters"][number]["notions"][number] => ({
    name,
    summary: "",
    definitions: [],
    dates: [],
    formulas: [],
    facts: [],
  });

  for (const line of lines) {
    const isBullet = /^[•\-*]/.test(line) || /^\d+[.)]\s/.test(line);
    if (isHeading(line) && !isBullet) {
      if (CHAPTER_RE.test(line)) {
        pushNotion();
        current = { title: stripHeading(line), notions: [] };
        structure.chapters.push(current);
        currentNotion = null;
        continue;
      }
      if (!currentNotion || currentNotion.name.length > 40) {
        pushNotion();
        currentNotion = newNotion(stripHeading(line));
        ensureChapter();
        continue;
      }
    }
    if (!currentNotion) {
      currentNotion = newNotion(stripHeading(line).slice(0, 60) || "Notion");
      ensureChapter();
    }
    const def = extractDefinitions([line])[0];
    if (def) currentNotion.definitions!.push(def);
    const date = extractDates([line])[0];
    if (date) currentNotion.dates!.push(date);
    const formula = extractFormulas([line])[0];
    if (formula) currentNotion.formulas!.push(formula);
    currentNotion.summary += (currentNotion.summary ? " " : "") + line.replace(/^[•\-*]\s*/, "");
  }
  pushNotion();

  structure.chapters = structure.chapters.filter((c) => c.notions.length > 0);
  return structure;
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483647;
  return h;
}

export function generateQuestionsLocal(
  structure: CourseStructure,
  targetGrade: number
): QuestionPayload[] {
  const questions: QuestionPayload[] = [];
  const allTerms: { term: string; notion: string }[] = [];
  for (const ch of structure.chapters)
    for (const n of ch.notions)
      for (const d of n.definitions ?? []) allTerms.push({ term: d.term, notion: n.name });

  const hard = targetGrade >= 19;
  const medium = targetGrade >= 17;

  for (const ch of structure.chapters) {
    for (const n of ch.notions) {
      const defs = n.definitions ?? [];
      for (const d of defs) {
        const distractors = shuffle(
          allTerms.filter((t) => t.term !== d.term).map((t) => t.term),
          hash(d.term)
        ).slice(0, 3);
        if (distractors.length >= 2) {
          questions.push({
            notion: n.name,
            type: "QCM",
            prompt: `Quelle notion correspond à cette définition : « ${d.definition} » ?`,
            choices: shuffle([d.term, ...distractors], hash(d.definition)),
            answer: d.term,
            explanation: `${d.term} : ${d.definition}`,
            difficulty: 1,
          });
          const wrongDef = allTerms.find((t) => t.term !== d.term);
          if (wrongDef) {
            const wrong = defs.find((x) => x.term === wrongDef.term)?.definition;
            if (wrong) {
              questions.push({
                notion: n.name,
                type: "TRUE_FALSE",
                prompt: `Vrai ou faux : « ${d.term} » désigne « ${wrong} ».`,
                choices: ["Vrai", "Faux"],
                answer: "Faux",
                explanation: `Non : ${d.term}, c'est « ${d.definition} ».`,
                difficulty: 1,
              });
            }
          }
          const cloze = d.definition.replace(new RegExp(d.term.split(/\s+/)[0], "i"), "______");
          if (cloze !== d.definition) {
            questions.push({
              notion: n.name,
              type: "CLOZE",
              prompt: `Complète : « ${cloze} »`,
              choices: [],
              answer: d.term.split(/\s+/)[0],
              explanation: `La réponse attendue est « ${d.term} ».`,
              difficulty: 2,
            });
          }
          questions.push({
            notion: n.name,
            type: "DEFINITION",
            prompt: `Définis : ${d.term}`,
            choices: [],
            answer: d.definition,
            explanation: `Réponse attendue : ${d.definition}`,
            difficulty: hard ? 3 : 2,
          });
        }
      }

      for (const dt of n.dates ?? []) {
        questions.push({
          notion: n.name,
          type: "SHORT_ANSWER",
          prompt: `À quelle date : ${dt.event} ?`,
          choices: [],
          answer: dt.date,
          explanation: `La réponse est ${dt.date}.`,
          difficulty: 1,
        });
      }

      for (const f of n.formulas ?? []) {
        questions.push({
          notion: n.name,
          type: "CALCULATION",
          prompt: `Quelle est la formule : ${f.name} ?`,
          choices: [],
          answer: f.formula,
          explanation: `${f.name} : ${f.formula}`,
          difficulty: 2,
        });
      }

      const sents = sentences(n.summary).slice(0, hard ? 4 : 2);
      for (const s of sents) {
        questions.push({
          notion: n.name,
          type: "COMPREHENSION",
          prompt: `Explique avec tes mots : « ${s} »`,
          choices: [],
          answer: s,
          explanation: `Élément de réponse : ${s}`,
          difficulty: hard ? 3 : 2,
        });
        const words = s.split(/\s+/).filter((w) => w.length > 4);
        if (words.length > 0) {
          const w = words[hash(s) % words.length].replace(/[.,;:!?]/g, "");
          questions.push({
            notion: n.name,
            type: "CLOZE",
            prompt: `Complète : « ${s.replace(w, "______")} »`,
            choices: [],
            answer: w,
            explanation: `Le mot manquant est « ${w} ».`,
            difficulty: medium ? 2 : 1,
          });
        }
      }

      if (hard) {
        questions.push({
          notion: n.name,
          type: "OPEN",
          prompt: `Question de réflexion : relie ${n.name} à un exemple concret et justifie ta réponse.`,
          choices: [],
          answer: "",
          explanation: `Reprends le résumé du cours : ${n.summary.slice(0, 300)}`,
          difficulty: 3,
        });
      }
    }

    const chapterDefs = ch.notions.flatMap((n) => n.definitions ?? []);
    if (chapterDefs.length >= 3) {
      const pairs = shuffle(chapterDefs, hash(ch.title))
        .slice(0, 4)
        .map((d) => ({ left: d.term, right: d.definition }));
      questions.push({
        notion: ch.title,
        type: "MATCHING",
        prompt: `Associe chaque terme à sa définition (${ch.title}).`,
        choices: pairs.map((p) => p.left),
        answer: JSON.stringify(pairs),
        explanation: "Les bonnes associations sont rappelées ci-contre.",
        difficulty: 2,
        pairs,
      });
    }
  }

  return questions;
}
