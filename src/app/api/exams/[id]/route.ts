import { prisma } from "@/lib/prisma";
import { withUser, ownedExam } from "@/lib/api-helpers";
import { computeProgress } from "@/lib/generator";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const exam = await ownedExam(user.id, id);
    const path = await prisma.learningPath.findUnique({
      where: { examId: exam.id },
      include: {
        levels: {
          orderBy: { index: "asc" },
          include: { activities: { orderBy: { index: "asc" } } },
        },
      },
    });
    const progress = path ? await computeProgress(path.id) : 0;
    if (path && path.progress !== progress) {
      await prisma.learningPath.update({ where: { id: path.id }, data: { progress } });
    }
    return { ...exam, path: path ? { ...path, progress } : null };
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const exam = await ownedExam(user.id, id);
    const body = (await request.json()) as {
      title?: string;
      targetGrade?: number;
      dailyMinutes?: number;
      examDate?: string | null;
      hardNotions?: string;
      status?: string;
    };
    return prisma.exam.update({
      where: { id: exam.id },
      data: {
        ...(body.title ? { title: body.title.trim() } : {}),
        ...(body.targetGrade ? { targetGrade: Math.min(21, Math.max(15, body.targetGrade)) } : {}),
        ...(body.dailyMinutes ? { dailyMinutes: body.dailyMinutes } : {}),
        ...(body.examDate !== undefined
          ? { examDate: body.examDate ? new Date(body.examDate) : null }
          : {}),
        ...(body.hardNotions !== undefined ? { hardNotions: body.hardNotions } : {}),
        ...(body.status ? { status: body.status } : {}),
      },
    });
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const exam = await ownedExam(user.id, id);
    await prisma.exam.delete({ where: { id: exam.id } });
    return { ok: true };
  });
}
