import { prisma } from "./prisma";

export const HEARTS_MAX = 5;
const HEART_REGEN_MINUTES = 30;

export async function ensureHearts(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return HEARTS_MAX;
  if (user.hearts >= HEARTS_MAX) return user.hearts;
  const elapsed = Date.now() - user.heartsUpdatedAt.getTime();
  const regen = Math.floor(elapsed / (HEART_REGEN_MINUTES * 60 * 1000));
  if (regen <= 0) return user.hearts;
  const hearts = Math.min(HEARTS_MAX, user.hearts + regen);
  await prisma.user.update({
    where: { id: userId },
    data: { hearts, heartsUpdatedAt: regen > 0 ? new Date() : user.heartsUpdatedAt },
  });
  return hearts;
}

export async function loseHeart(userId: string): Promise<number> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.hearts <= 0) return user?.hearts ?? 0;
  const hearts = user.hearts - 1;
  await prisma.user.update({
    where: { id: userId },
    data: { hearts, heartsUpdatedAt: user.hearts === HEARTS_MAX ? new Date() : user.heartsUpdatedAt },
  });
  return hearts;
}

export async function restoreHearts(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { hearts: HEARTS_MAX, heartsUpdatedAt: new Date() },
  });
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function awardXp(
  userId: string,
  amount: number,
  reason: string
): Promise<{ xpTotal: number; streakCount: number; bonus: number }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { xpTotal: 0, streakCount: 0, bonus: 0 };

  let bonus = 0;
  const t = today();
  let streakCount = user.streakCount;
  if (user.lastActiveDate !== t) {
    const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
    streakCount = user.lastActiveDate === yesterday ? user.streakCount + 1 : 1;
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { xpTotal: { increment: amount + bonus }, streakCount, lastActiveDate: t },
    }),
    prisma.xPTransaction.create({ data: { userId, amount, reason } }),
    prisma.dailyProgress.upsert({
      where: { userId_date: { userId, date: t } },
      create: { userId, date: t, xp: amount + bonus, minutes: 0 },
      update: { xp: { increment: amount + bonus } },
    }),
  ]);

  if (streakCount >= 3) await unlockReward(userId, `STREAK_${streakCount}`);
  return { xpTotal: user.xpTotal + amount + bonus, streakCount, bonus };
}

export async function trackDailyAnswer(userId: string, correct: boolean, minutes: number): Promise<void> {
  const t = today();
  await prisma.dailyProgress.upsert({
    where: { userId_date: { userId, date: t } },
    create: { userId, date: t, answered: 1, correct: correct ? 1 : 0, minutes },
    update: {
      answered: { increment: 1 },
      ...(correct ? { correct: { increment: 1 } } : {}),
      minutes: { increment: minutes },
    },
  });
}

export async function unlockReward(userId: string, code: string): Promise<boolean> {
  const exists = await prisma.reward.findUnique({
    where: { userId_code: { userId, code } },
  });
  if (exists) return false;
  await prisma.reward.create({ data: { userId, code } });
  return true;
}

export const BADGES: Record<string, { name: string; description: string; emoji: string }> = {
  FIRST_ACTIVITY: { name: "Premier pas", description: "Terminer une première activité", emoji: "🚀" },
  PERFECT_QUIZ: { name: "Sans faute", description: "Un quiz à 100 %", emoji: "🎯" },
  LEVEL_COMPLETE: { name: "Niveau franchi", description: "Terminer un niveau complet", emoji: "🏅" },
  STREAK_3: { name: "Série de 3", description: "3 jours de révision d'affilée", emoji: "🔥" },
  STREAK_7: { name: "Série de 7", description: "7 jours de révision d'affilée", emoji: "⚡" },
  MASTERY_80: { name: "En route vers le 20", description: "80 % de maîtrise d'un cours", emoji: "🌟" },
  EXAM_READY: { name: "Prêt pour le contrôle", description: "Parcours terminé à 100 %", emoji: "🏆" },
};
