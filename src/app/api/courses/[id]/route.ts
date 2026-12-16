import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

type Params = { params: Promise<{ id: string }> };

async function ownedCourse(userId: string, courseId: string) {
  const course = await prisma.course.findFirst({
    where: { id: courseId, subject: { userId } },
  });
  if (!course) throw new Error("NOT_FOUND");
  return course;
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const body = (await request.json()) as { title?: string; examDate?: string | null; rawText?: string };
    const course = await ownedCourse(user.id, id);
    return prisma.course.update({
      where: { id: course.id },
      data: {
        ...(body.title ? { title: body.title.trim() } : {}),
        ...(body.examDate !== undefined
          ? { examDate: body.examDate ? new Date(body.examDate) : null }
          : {}),
        ...(body.rawText !== undefined ? { rawText: body.rawText } : {}),
      },
    });
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const course = await ownedCourse(user.id, id);
    await prisma.course.delete({ where: { id: course.id } });
    return { ok: true };
  });
}
