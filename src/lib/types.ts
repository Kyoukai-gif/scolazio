/** Structure organisée du cours, produite par l'IA ou par l'analyse locale. */

export interface Chapter {
  title: string;
  notions: Notion[];
}

export interface Notion {
  name: string;
  summary: string;
  definitions?: { term: string; definition: string }[];
  dates?: { date: string; event: string }[];
  formulas?: { name: string; formula: string }[];
  facts?: string[];
  sourceRef?: string;
}

export interface CourseStructure {
  title: string;
  subject: string;
  schoolLevel: string;
  chapters: Chapter[];
}

export const QUESTION_TYPES = [
  "QCM",
  "TRUE_FALSE",
  "SHORT_ANSWER",
  "OPEN",
  "CLOZE",
  "MATCHING",
  "DEFINITION",
  "CALCULATION",
  "PROBLEM",
  "COMPREHENSION",
  "MEMORIZATION",
  "TIMED_TEST",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export interface QuestionPayload {
  notion: string;
  type: QuestionType;
  prompt: string;
  choices: string[];
  answer: string;
  explanation: string;
  difficulty: 1 | 2 | 3;
  sourceRef?: string;
  pairs?: { left: string; right: string }[];
}

export interface ActivityConfig {
  questionIds?: string[];
  lesson?: { notion: string; title: string; content: string };
  timeLimitSec?: number;
}

export const LEVEL_THEMES = [
  { name: "Comprendre la leçon", theme: "understand", color: "#3B82F6", xp: 30 },
  { name: "Apprendre par cœur", theme: "memorize", color: "#8B5CF6", xp: 40 },
  { name: "S'entraîner", theme: "practice", color: "#F59E0B", xp: 50 },
  { name: "Maîtriser", theme: "master", color: "#EF4444", xp: 60 },
  { name: "Contrôle final", theme: "final", color: "#10B981", xp: 100 },
] as const;

export interface AnswerResult {
  correct: boolean;
  expected: string;
  explanation: string;
  normalizedGiven: string;
}

export const MASTERY_LABELS = [
  "Non découverte",
  "À apprendre",
  "En cours d'acquisition",
  "Bien maîtrisée",
  "Parfaitement maîtrisée",
] as const;
