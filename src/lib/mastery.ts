import { prisma } from "./prisma";
import { unlockReward, BADGES } from "./xp";
import type { Question } from "@prisma/client";

/**
 * Maîtrise par notion : dépend des résultats, de leur difficulté et de la
 * répétition dans le temps. Score 0-100, 5 niveaux de maîtrise.
 */

const GAIN: Record<number, number> = { 1: 8, 2: 12, 3: 18 };

export function masteryLevel(score: number): number {
  if (score >= 90) return 4;
  if (score >= 70) return 3;
  if (score >= 40) return 2;
  if (score > 0) return 1;
  return 0;
}

export async function recordMastery(
  userId: string,
  courseId: string,
  notion: string,
  difficulty: number,
  correct: boolean
): Promise<void> {
  if (!notion) return;
  const existing = await prisma.mastery.findUnique({
    where: { userId_courseId_notion: { userId, courseId, notion } },
  });
  const delta = correct ? (GAIN[difficulty] ?? 8) : -15;
  const score = Math.max(0, Math.min(100, (existing?.score ?? 0) + delta));
  await prisma.mastery.upsert({
    where: { userId_courseId_notion: { userId, courseId, notion } },
    create: { userId, courseId, notion, score, level: masteryLevel(score) },
    update: { score, level: masteryLevel(score), lastReviewedAt: new Date() },
  });

  const masteries = await prisma.mastery.findMany({ where: { userId, courseId } });
  if (masteries.length > 0) {
    const avg = masteries.reduce((s, m) => s + m.score, 0) / masteries.length;
    if (avg >= 80) await unlockReward(userId, "MASTERY_80");
  }
}

export async function recordMistake(userId: string, question: Question): Promise<void> {
  const existing = await prisma.mistake.findUnique({
    where: { userId_questionId: { userId, questionId: question.id } },
  });
  if (existing) {
    await prisma.mistake.update({
      where: { id: existing.id },
      data: { count: { increment: 1 }, resolved: false, lastAt: new Date() },
    });
  } else {
    await prisma.mistake.create({ data: { userId, questionId: question.id } });
  }
}

export async function resolveMistake(userId: string, questionId: string): Promise<void> {
  await prisma.mistake.updateMany({
    where: { userId, questionId, resolved: false },
    data: { resolved: true },
  });
}

export function badgeInfo(code: string) {
  return BADGES[code] ?? { name: code, description: "", emoji: "🎖️" };
}
