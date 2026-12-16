import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const activity = await prisma.activity.findUnique({
      where: { id },
      include: {
        level: {
          include: { path: { include: { exam: { include: { subject: true, course: true } } } } },
        },
      },
    });
    if (!activity || activity.level.path.exam.userId !== user.id) throw new Error("NOT_FOUND");

    const config = JSON.parse(activity.config || "{}") as { questionIds?: string[]; lesson?: { notion: string; title: string; content: string }; timeLimitSec?: number };
    const questions = (config.questionIds ?? []).length
      ? await prisma.question.findMany({
          where: { id: { in: config.questionIds }, course: { subject: { userId: user.id } } },
        })
      : [];

    const ordered = (config.questionIds ?? [])
      .map((qid) => questions.find((q) => q.id === qid))
      .filter(Boolean)
      .map((q) => ({
        id: q!.id,
        notion: q!.notion,
        type: q!.type,
        prompt: q!.prompt,
        choices: JSON.parse(q!.choices) as string[],
        pairs: q!.type === "MATCHING" ? safePairs(q!.answer) : undefined,
        difficulty: q!.difficulty,
      }));

    return {
      activity: {
        id: activity.id,
        type: activity.type,
        title: activity.title,
        status: activity.status,
        xpValue: activity.xpValue,
        durationMin: activity.durationMin,
      },
      levelName: activity.level.name,
      examTitle: activity.level.path.exam.title,
      subjectName: activity.level.path.exam.subject.name,
      lesson: config.lesson ?? null,
      timeLimitSec: config.timeLimitSec ?? null,
      questions: ordered,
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
