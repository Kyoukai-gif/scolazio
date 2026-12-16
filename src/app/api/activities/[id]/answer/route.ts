import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";
import { loseHeart, trackDailyAnswer } from "@/lib/xp";
import { recordMastery, recordMistake } from "@/lib/mastery";

type Params = { params: Promise<{ id: string }> };

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s/]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function checkAnswer(
  expected: string,
  given: string,
  type: string
): boolean {
  if (type === "OPEN") return false;
  if (type === "MATCHING") {
    try {
      const expectedPairs = JSON.parse(expected) as { left: string; right: string }[];
      const givenPairs = JSON.parse(given) as { left: string; right: string }[];
      if (!Array.isArray(givenPairs) || givenPairs.length !== expectedPairs.length) return false;
      const map = new Map(givenPairs.map((p) => [normalize(p.left), normalize(p.right)]));
      return expectedPairs.every((p) => map.get(normalize(p.left)) === normalize(p.right));
    } catch {
      return false;
    }
  }
  if (type === "TRUE_FALSE") return normalize(given) === normalize(expected);
  return normalize(given) === normalize(expected);
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const body = (await request.json()) as {
      questionId?: string;
      given?: string;
      timeMs?: number;
      selfVerdict?: boolean;
    };
    if (!body.questionId || body.given === undefined) {
      throw new Error("Réponse incomplète.");
    }

    const activity = await prisma.activity.findUnique({
      where: { id },
      include: { level: { include: { path: { include: { exam: true } } } } },
    });
    if (!activity || activity.level.path.exam.userId !== user.id) throw new Error("NOT_FOUND");

    const question = await prisma.question.findFirst({
      where: { id: body.questionId, course: { subject: { userId: user.id } } },
    });
    if (!question) throw new Error("NOT_FOUND");

    const isOpen = question.type === "OPEN";
    const correct = isOpen
      ? Boolean(body.selfVerdict)
      : checkAnswer(question.answer, body.given, question.type);

    await prisma.userResponse.create({
      data: {
        userId: user.id,
        questionId: question.id,
        activityId: activity.id,
        given: String(body.given).slice(0, 2000),
        correct,
        timeMs: Math.max(0, Math.min(600000, body.timeMs ?? 0)),
      },
    });

    await recordMastery(user.id, question.courseId, question.notion, question.difficulty, correct);
    if (!correct) {
      await recordMistake(user.id, question);
    } else {
      await prisma.mistake.updateMany({
        where: { userId: user.id, questionId: question.id, resolved: false },
        data: { resolved: true },
      });
    }
    await trackDailyAnswer(user.id, correct, 0);

    let heartsLost = 0;
    if (!correct && !isOpen && (activity.type === "quiz" || activity.type === "timed")) {
      heartsLost = 1;
      await loseHeart(user.id);
    }

    const expectedDisplay =
      question.type === "MATCHING"
        ? safePairs(question.answer)
            .map((p) => `${p.left} → ${p.right}`)
            .join(" · ")
        : question.answer;

    return {
      correct,
      expected: expectedDisplay,
      explanation: question.explanation,
      heartsLost,
    };
  });
}

function safePairs(answer: string): { left: string; right: string }[] {
  try {
    const parsed = JSON.parse(answer);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
