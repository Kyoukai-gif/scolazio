import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";
import { awardXp, trackDailyAnswer, unlockReward } from "@/lib/xp";
import { refreshUnlocks, computeProgress } from "@/lib/generator";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const body = (await request.json()) as {
      correctCount?: number;
      total?: number;
      minutes?: number;
      completed?: boolean;
    };

    const activity = await prisma.activity.findUnique({
      where: { id },
      include: { level: { include: { path: { include: { exam: true } } } } },
    });
    if (!activity || activity.level.path.exam.userId !== user.id) throw new Error("NOT_FOUND");

    const minutes = Math.max(0, Math.min(120, body.minutes ?? activity.durationMin));
    const total = Math.max(1, body.total ?? 1);
    const correctCount = Math.max(0, Math.min(total, body.correctCount ?? 0));
    const score = Math.round((correctCount / total) * 100);

    const alreadyDone = activity.status === "done";
    let xpEarned = 0;
    let badges: string[] = [];

    if (!alreadyDone && body.completed !== false) {
      const base = activity.xpValue;
      const bonus = score === 100 ? Math.round(base * 0.25) : 0;
      xpEarned = Math.round((base * score) / 100) + bonus;

      await prisma.activity.update({
        where: { id: activity.id },
        data: { status: "done", score, completedAt: new Date() },
      });

      await awardXp(user.id, xpEarned, `Activité : ${activity.title}`);
      await trackDailyAnswer(user.id, correctCount >= total / 2, minutes);

      if (await unlockReward(user.id, "FIRST_ACTIVITY")) badges.push("FIRST_ACTIVITY");
      if (score === 100 && (await unlockReward(user.id, "PERFECT_QUIZ"))) badges.push("PERFECT_QUIZ");

      const siblings = await prisma.activity.findMany({
        where: { levelId: activity.levelId },
      });
      if (siblings.every((a) => a.id === activity.id || a.status === "done")) {
        if (await unlockReward(user.id, "LEVEL_COMPLETE")) badges.push("LEVEL_COMPLETE");
      }
    } else {
      await trackDailyAnswer(user.id, correctCount >= total / 2, minutes);
    }

    await refreshUnlocks(activity.level.pathId);
    const progress = await computeProgress(activity.level.pathId);
    await prisma.learningPath.update({
      where: { id: activity.level.pathId },
      data: { progress },
    });
    if (progress === 100 && (await unlockReward(user.id, "EXAM_READY"))) badges.push("EXAM_READY");

    const user_ = await prisma.user.findUnique({ where: { id: user.id } });

    return {
      ok: true,
      xpEarned,
      score,
      badges,
      progress,
      hearts: user_?.hearts ?? 5,
      xpTotal: user_?.xpTotal ?? 0,
      nextActivityId: await nextActivityId(activity.level.pathId),
    };
  });
}

async function nextActivityId(pathId: string): Promise<string | null> {
  const levels = await prisma.learningLevel.findMany({
    where: { pathId },
    orderBy: { index: "asc" },
    include: { activities: { orderBy: { index: "asc" } } },
  });
  for (const level of levels) {
    const next = level.activities.find((a) => a.status === "available");
    if (next) return next.id;
  }
  return null;
}
