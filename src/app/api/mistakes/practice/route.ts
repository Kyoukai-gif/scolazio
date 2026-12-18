import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";
import { trackDailyAnswer } from "@/lib/xp";
import { recordMastery } from "@/lib/mastery";

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s/]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Entraînement ciblé sur les erreurs récurrentes. */
export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = (await request.json()) as { questionId?: string; given?: string };
    const question = await prisma.question.findFirst({
      where: { id: body.questionId ?? "", course: { subject: { userId: user.id } } },
    });
    if (!question) throw new Error("NOT_FOUND");
    const correct = normalize(question.answer) === normalize(body.given ?? "");
    await prisma.userResponse.create({
      data: { userId: user.id, questionId: question.id, given: String(body.given ?? "").slice(0, 2000), correct },
    });
    await recordMastery(user.id, question.courseId, question.notion, question.difficulty, correct);
    await trackDailyAnswer(user.id, correct, 1);
    if (correct) {
      await prisma.mistake.updateMany({
        where: { userId: user.id, questionId: question.id, resolved: false },
        data: { resolved: true },
      });
    } else {
      await prisma.mistake.updateMany({
        where: { userId: user.id, questionId: question.id },
        data: { count: { increment: 1 }, lastAt: new Date(), resolved: false },
      });
    }
    return {
      correct,
      expected: question.answer,
      explanation: question.explanation,
    };
  });
}
