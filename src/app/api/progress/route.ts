import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";
import { BADGES } from "@/lib/xp";

export async function GET() {
  return withUser(async (user) => {
    const [masteries, responses, mistakes, rewards, daily, exams, xpTransactions] = await Promise.all([
      prisma.mastery.findMany({ where: { userId: user.id }, orderBy: { score: "asc" } }),
      prisma.userResponse.findMany({ where: { userId: user.id }, orderBy: { answeredAt: "desc" } }),
      prisma.mistake.findMany({
        where: { userId: user.id, resolved: false },
        include: { question: true },
        orderBy: { count: "desc" },
        take: 15,
      }),
      prisma.reward.findMany({ where: { userId: user.id } }),
      prisma.dailyProgress.findMany({ where: { userId: user.id }, orderBy: { date: "desc" }, take: 14 }),
      prisma.exam.findMany({ where: { userId: user.id }, include: { path: true, subject: true } }),
      prisma.xPTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    ]);

    const answered = responses.length;
    const correct = responses.filter((r) => r.correct).length;
    const last7 = daily.slice(0, 7).reverse();
    const globalMastery =
      masteries.length > 0
        ? Math.round(masteries.reduce((s, m) => s + m.score, 0) / masteries.length)
        : 0;

    return {
      user: { xpTotal: user.xpTotal, streakCount: user.streakCount, hearts: user.hearts },
      answered,
      correct,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
      errorCount: responses.length - correct,
      minutes: daily.reduce((s, d) => s + d.minutes, 0),
      mastery: { global: globalMastery, byNotion: masteries },
      mistakes: mistakes.map((m) => ({
        id: m.id,
        count: m.count,
        notion: m.question.notion,
        prompt: m.question.prompt,
        questionId: m.question.id,
      })),
      badges: rewards.map((r) => ({ code: r.code, ...BADGES[r.code], unlockedAt: r.unlockedAt })),
      daily: last7,
      exams: exams.map((e) => ({
        id: e.id,
        title: e.title,
        subject: e.subject.name,
        progress: e.path?.progress ?? 0,
      })),
      recentXp: xpTransactions,
    };
  });
}
