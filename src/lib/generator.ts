import { prisma } from "./prisma";
import { LEVEL_THEMES, type ActivityConfig, type QuestionPayload } from "./types";

/**
 * Construction du parcours de révision personnalisé :
 * 5 niveaux × 5 activités, difficulté et exigence adaptées à la note cible,
 * répartition quotidienne calée sur le temps disponible et la date du contrôle.
 */

const ACTIVITIES_PER_LEVEL = 5;

function poolFor(theme: string, questions: (QuestionPayload & { id: string })[]) {
  const by = (types: string[]) => questions.filter((q) => types.includes(q.type));
  switch (theme) {
    case "understand":
      return {
        quizTypes: ["COMPREHENSION", "QCM", "TRUE_FALSE"],
        lessonCount: 2,
        difficultyMax: 2,
      };
    case "memorize":
      return { quizTypes: ["DEFINITION", "CLOZE", "MATCHING", "MEMORIZATION"], lessonCount: 0, difficultyMax: 2 };
    case "practice":
      return { quizTypes: ["QCM", "TRUE_FALSE", "SHORT_ANSWER", "CLOZE"], lessonCount: 0, difficultyMax: 2 };
    case "master":
      return { quizTypes: ["PROBLEM", "CALCULATION", "OPEN", "SHORT_ANSWER", "COMPREHENSION"], lessonCount: 0, difficultyMax: 3 };
    case "final":
      return { quizTypes: ["QCM", "CLOZE", "DEFINITION", "SHORT_ANSWER", "CALCULATION", "PROBLEM"], lessonCount: 0, difficultyMax: 3 };
    default:
      return { quizTypes: ["QCM"], lessonCount: 0, difficultyMax: 1 };
  }
}

function roundRobin<T>(items: T[], buckets: number): T[][] {
  const out: T[][] = Array.from({ length: buckets }, () => []);
  items.forEach((item, i) => out[i % buckets].push(item));
  return out;
}

export interface BuildPathInput {
  examId: string;
  courseId: string;
  dailyMinutes: number;
  targetGrade: number;
  hardNotions: string;
  structure: { chapters: { notions: { name: string; summary: string }[] }[] };
  questions: (QuestionPayload & { id: string })[];
  generator: "ai" | "local";
}

export async function buildPath(input: BuildPathInput): Promise<string> {
  await prisma.learningPath.deleteMany({ where: { exam: { id: input.examId } } });

  const notions = input.structure.chapters.flatMap((c) => c.notions.map((n) => n.name));
  const focusNotions = input.hardNotions
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const sortedQuestions = [...input.questions].sort((a, b) => {
    const fa = focusNotions.some((n) => a.notion.toLowerCase().includes(n.toLowerCase())) ? 1 : 0;
    const fb = focusNotions.some((n) => b.notion.toLowerCase().includes(n.toLowerCase())) ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return a.difficulty - b.difficulty;
  });

  const path = await prisma.learningPath.create({
    data: { examId: input.examId, generator: input.generator },
  });

  for (let li = 0; li < LEVEL_THEMES.length; li++) {
    const theme = LEVEL_THEMES[li];
    const level = await prisma.learningLevel.create({
      data: {
        pathId: path.id,
        index: li + 1,
        name: `Niveau ${li + 1} — ${theme.name}`,
        theme: theme.theme,
        xpReward: theme.xp,
      },
    });

    const pool = poolFor(theme.theme, sortedQuestions);
    const eligible = sortedQuestions.filter(
      (q) => pool.quizTypes.includes(q.type) && q.difficulty <= pool.difficultyMax + (input.targetGrade >= 19 ? 1 : 0)
    );
    const quizCount = ACTIVITIES_PER_LEVEL - pool.lessonCount;
    const groups = roundRobin(eligible, quizCount).filter((g) => g.length > 0);

    const perActivityMin = Math.max(4, Math.min(10, Math.round(input.dailyMinutes / ACTIVITIES_PER_LEVEL)));
    const activities: {
      index: number;
      type: string;
      title: string;
      notion: string;
      config: string;
      durationMin: number;
      xpValue: number;
    }[] = [];

    let ai = 0;
    for (let k = 0; k < pool.lessonCount; k++) {
      const notionName = notions[k % Math.max(notions.length, 1)] ?? "Leçon";
      const notionData = input.structure.chapters.flatMap((c) => c.notions).find((n) => n.name === notionName);
      const config: ActivityConfig = {
        lesson: {
          notion: notionName,
          title: notionData?.name ?? notionName,
          content: notionData?.summary ?? "Contenu du cours indisponible.",
        },
      };
      activities.push({
        index: ai++,
        type: "lesson",
        title: `Comprendre : ${notionName}`,
        notion: notionName,
        config: JSON.stringify(config),
        durationMin: perActivityMin,
        xpValue: Math.round(theme.xp / ACTIVITIES_PER_LEVEL),
      });
    }
    for (const group of groups) {
      const mainType = group[0].type;
      const label: Record<string, string> = {
        QCM: "Quiz",
        TRUE_FALSE: "Vrai ou faux",
        SHORT_ANSWER: "Réponses courtes",
        OPEN: "Questions ouvertes",
        CLOZE: "Texte à trous",
        MATCHING: "Associations",
        DEFINITION: "Définitions",
        CALCULATION: "Exercices de calcul",
        PROBLEM: "Résolution de problèmes",
        COMPREHENSION: "Compréhension",
        MEMORIZATION: "Mémorisation",
        TIMED_TEST: "Test chronométré",
      };
      const isTimed = theme.theme === "final";
      const config: ActivityConfig = {
        questionIds: group.map((q) => q.id),
        ...(isTimed ? { timeLimitSec: 60 * group.length } : {}),
      };
      activities.push({
        index: ai++,
        type: isTimed ? "timed" : "quiz",
        title: `${label[mainType] ?? "Quiz"} : ${group[0].notion}`,
        notion: group[0].notion,
        config: JSON.stringify(config),
        durationMin: perActivityMin,
        xpValue: Math.max(5, Math.round((theme.xp / ACTIVITIES_PER_LEVEL) * (1 + (mainType === "OPEN" || mainType === "PROBLEM" ? 0.5 : 0)))),
      });
    }

    for (const a of activities.slice(0, ACTIVITIES_PER_LEVEL)) {
      await prisma.activity.create({ data: { ...a, levelId: level.id } });
    }
  }

  await refreshUnlocks(path.id);
  return path.id;
}

/** Recalcule les déverrouillages de façon idempotente après chaque activité. */
export async function refreshUnlocks(pathId: string): Promise<void> {
  const levels = await prisma.learningLevel.findMany({
    where: { pathId },
    orderBy: { index: "asc" },
    include: { activities: { orderBy: { index: "asc" } } },
  });
  let previousLevelComplete = true;
  for (const level of levels) {
    let previousDone = true;
    let levelComplete = true;
    for (const activity of level.activities) {
      const isDone = activity.status === "done";
      if (isDone) continue;
      if (previousLevelComplete && previousDone && activity.status !== "available") {
        await prisma.activity.update({ where: { id: activity.id }, data: { status: "available" } });
      } else if ((!previousLevelComplete || !previousDone) && activity.status !== "locked") {
        await prisma.activity.update({ where: { id: activity.id }, data: { status: "locked" } });
      }
      previousDone = isDone;
      if (!isDone) levelComplete = false;
    }
    if (level.activities.length === 0) levelComplete = false;
    previousLevelComplete = levelComplete;
  }
}

export async function computeProgress(pathId: string): Promise<number> {
  const levels = await prisma.learningLevel.findMany({
    where: { pathId },
    include: { activities: true },
  });
  const all = levels.flatMap((l) => l.activities);
  if (all.length === 0) return 0;
  const done = all.filter((a) => a.status === "done").length;
  return Math.round((done / all.length) * 100);
}
