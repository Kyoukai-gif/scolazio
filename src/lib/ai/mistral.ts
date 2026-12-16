import type { CourseStructure, QuestionPayload } from "../types";

/**
 * Service IA (Mistral). Toutes les clés restent côté serveur (variables
 * d'environnement). Si MISTRAL_API_KEY n'est pas configurée, l'application
 * bascule sur le générateur local : aucune analyse n'est alors prétendue.
 */

const API_BASE = "https://api.mistral.ai/v1";

export function isAIConfigured(): boolean {
  return Boolean(process.env.MISTRAL_API_KEY);
}

function apiKey(): string {
  const key = process.env.MISTRAL_API_KEY;
  if (!key) throw new Error("AI_NOT_CONFIGURED");
  return key;
}

async function chat(messages: unknown[], jsonMode = true): Promise<string> {
  const res = await fetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify({
      model: process.env.MISTRAL_TEXT_MODEL || "mistral-large-latest",
      messages,
      temperature: 0.2,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`MISTRAL_API_ERROR ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

export interface OCRResult {
  fileName: string;
  text: string;
  pages: number;
}

export async function ocrDocument(
  base64: string,
  mimeType: string,
  fileName: string
): Promise<OCRResult> {
  const documentType = mimeType === "application/pdf" ? "document_url" : "image_url";
  const res = await fetch(`${API_BASE}/ocr`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: JSON.stringify({
      model: process.env.MISTRAL_OCR_MODEL || "mistral-ocr-latest",
      document: { type: documentType, [documentType]: `data:${mimeType};base64,${base64}` },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`MISTRAL_OCR_ERROR ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { pages?: { markdown?: string }[] };
  const text = (data.pages ?? []).map((p) => p.markdown ?? "").join("\n\n");
  return { fileName, text, pages: data.pages?.length ?? 0 };
}

export async function aiStructureCourse(input: {
  texts: string[];
  title: string;
  subject: string;
  schoolLevel: string;
}): Promise<CourseStructure> {
  const content = await chat([
    {
      role: "system",
      content:
        "Tu es un professeur expert. Analyse le cours fourni et renvoie STRICTEMENT un JSON " +
        "conforme à ce schéma : {\"title\":string,\"subject\":string,\"schoolLevel\":string," +
        "\"chapters\":[{\"title\":string,\"notions\":[{\"name\":string,\"summary\":string," +
        "\"definitions\":[{\"term\":string,\"definition\":string}]," +
        "\"dates\":[{\"date\":string,\"event\":string}]," +
        "\"formulas\":[{\"name\":string,\"formula\":string}],\"facts\":[]}]}]}. " +
        "Règle absolue : n'utilise QUE le contenu du document fourni. Conserve exactement les " +
        "dates, noms, chiffres, formules et vocabulaire du cours. N'invente rien. Si un passage " +
        "est ambigu, signale-le dans une entrée \"facts\" préfixée par \"À vérifier :\".",
    },
    {
      role: "user",
      content: `Titre du cours : ${input.title}\nMatière : ${input.subject}\nNiveau : ${input.schoolLevel}\n\nContenu extrait des documents :\n\n${input.texts.join("\n\n---\n\n").slice(0, 60_000)}`,
    },
  ]);
  return JSON.parse(content) as CourseStructure;
}

export async function aiGenerateQuestions(input: {
  structure: CourseStructure;
  targetGrade: number;
  hardNotions: string;
}): Promise<QuestionPayload[]> {
  const content = await chat([
    {
      role: "system",
      content:
        "Tu génères des exercices de révision STRICTEMENT à partir du cours fourni. Renvoie " +
        "STRICTEMENT un JSON {\"questions\":[{\"notion\":string,\"type\":\"QCM|TRUE_FALSE|" +
        "SHORT_ANSWER|OPEN|CLOZE|MATCHING|DEFINITION|CALCULATION|PROBLEM|COMPREHENSION|" +
        "MEMORIZATION\",\"prompt\":string,\"choices\":string[],\"answer\":string," +
        "\"explanation\":string,\"difficulty\":1|2|3,\"pairs\":[{\"left\":string,\"right\":string}]}]}. " +
        "Chaque explication doit enseigner pourquoi la réponse est correcte, pas seulement la donner. " +
        "N'invente aucun contenu absent du cours. Pour MATCHING, mets les paires dans \"pairs\" et " +
        "un résumé dans \"answer\". 40 à 60 questions, difficulté adaptée à la note cible.",
    },
    {
      role: "user",
      content: `Note cible : ${input.targetGrade}/20${input.hardNotions ? `\nNotions difficiles pour l'élève : ${input.hardNotions}` : ""}\n\nCours structuré :\n${JSON.stringify(input.structure).slice(0, 60_000)}`,
    },
  ]);
  const parsed = JSON.parse(content) as { questions: QuestionPayload[] };
  return parsed.questions;
}
