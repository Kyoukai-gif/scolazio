import { prisma } from "@/lib/prisma";
import { withUser, ownedExam } from "@/lib/api-helpers";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const exam = await ownedExam(user.id, id);
    await prisma.activity.updateMany({
      where: { level: { path: { examId: exam.id } } },
      data: { status: "locked", score: null, completedAt: null },
    });
    await prisma.learningPath.updateMany({
      where: { examId: exam.id },
      data: { progress: 0 },
    });
    const first = await prisma.activity.findFirst({
      where: { level: { path: { examId: exam.id } }, index: 0 },
      orderBy: { level: { index: "asc" } },
    });
    if (first) {
      await prisma.activity.update({ where: { id: first.id }, data: { status: "available" } });
    }
    return { ok: true };
  });
}
