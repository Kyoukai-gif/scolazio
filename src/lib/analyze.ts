import { readFile } from "fs/promises";
import { prisma } from "./prisma";
import { parseCourseText, generateQuestionsLocal } from "./ai/local";
import { aiStructureCourse, aiGenerateQuestions, isAIConfigured, ocrDocument } from "./ai/mistral";
import type { CourseStructure, QuestionPayload } from "./types";

export interface AnalysisResult {
  structure: CourseStructure;
  questions: QuestionPayload[];
  generator: "ai" | "local";
  warning: string | null;
}

interface AnalyzeInput {
  courseId: string;
  courseTitle: string;
  subjectName: string;
  schoolLevel: string;
  targetGrade: number;
  hardNotions: string;
  lessonText: string;
  useAI?: boolean;
}

/**
 * Pipeline d'analyse d'un cours : OCR (si IA), structuration, génération des
 * questions. En cas d'échec de l'IA, bascule explicite vers le générateur
 * local avec un avertissement — l'application n'affiche jamais une analyse IA
 * qui n'a pas réellement abouti.
 */
export async function analyzeCourse(input: AnalyzeInput): Promise<AnalysisResult> {
  const wantAI = input.useAI !== false && isAIConfigured();

  if (wantAI) {
    try {
      const docs = await prisma.uploadedDocument.findMany({ where: { courseId: input.courseId } });
      for (const doc of docs) {
        if (doc.extractedText) continue;
        const data = await readFile(doc.storagePath);
        const ocr = await ocrDocument(data.toString("base64"), doc.mimeType, doc.fileName);
        await prisma.uploadedDocument.update({
          where: { id: doc.id },
          data: { extractedText: ocr.text, status: `analysé (${ocr.pages} page${ocr.pages > 1 ? "s" : ""})` },
        });
      }
      const refreshed = await prisma.uploadedDocument.findMany({ where: { courseId: input.courseId } });
      const docTexts = refreshed.map((d) => d.extractedText).filter(Boolean);
      const allTexts = [...docTexts, input.lessonText].filter((t) => t && t.length > 0);
      if (allTexts.length === 0) {
        throw new Error("Aucun contenu analysable : importez des documents ou collez le texte du cours.");
      }
      const structure = await aiStructureCourse({
        texts: allTexts,
        title: input.courseTitle,
        subject: input.subjectName,
        schoolLevel: input.schoolLevel,
      });
      const questions = await aiGenerateQuestions({
        structure,
        targetGrade: input.targetGrade,
        hardNotions: input.hardNotions,
      });
      if (questions && questions.length > 0) {
        return { structure, questions, generator: "ai", warning: null };
      }
      throw new Error("L'IA n'a produit aucune question exploitable.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erreur IA";
      if (input.lessonText.trim()) {
        const structure = parseCourseText(input.lessonText, input.courseTitle, input.subjectName, input.schoolLevel);
        const questions = generateQuestionsLocal(structure, input.targetGrade);
        if (questions.length > 0) {
          return {
            structure,
            questions,
            generator: "local",
            warning: `Analyse IA indisponible (${message.slice(0, 120)}). Le parcours a été généré localement à partir du texte du cours.`,
          };
        }
      }
      throw new Error(`L'analyse IA a échoué (${message.slice(0, 200)}). Collez le texte du cours pour générer un parcours localement, ou réessayez plus tard.`);
    }
  }

  if (!input.lessonText.trim()) {
    throw new Error(
      "IA non configurée : collez le texte de votre cours pour générer le parcours, ou configurez MISTRAL_API_KEY pour l'analyse automatique des photos et PDF."
    );
  }
  const structure = parseCourseText(input.lessonText, input.courseTitle, input.subjectName, input.schoolLevel);
  const questions = generateQuestionsLocal(structure, input.targetGrade);
  if (questions.length === 0) {
    throw new Error("Le texte fourni ne contient pas assez de contenu exploitable (définitions, dates, phrases complètes).");
  }
  return { structure, questions, generator: "local", warning: null };
}

export async function saveAnalysis(
  courseId: string,
  analysis: AnalysisResult
): Promise<void> {
  await prisma.question.deleteMany({ where: { courseId } });
  await prisma.question.createMany({
    data: analysis.questions.map((q) => ({
      courseId,
      notion: q.notion,
      type: q.type,
      prompt: q.prompt,
      choices: JSON.stringify(q.choices ?? []),
      answer: q.answer,
      explanation: q.explanation,
      difficulty: q.difficulty,
      sourceRef: q.sourceRef ?? "",
    })),
  });
  await prisma.course.update({
    where: { id: courseId },
    data: { structured: JSON.stringify(analysis.structure) },
  });
}
