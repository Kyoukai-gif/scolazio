import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = (await request.json()) as { subjectId?: string; title?: string };
    const title = body.title?.trim();
    if (!title) throw new Error("Le titre du cours est requis.");
    const subject = await prisma.subject.findFirst({ where: { id: body.subjectId ?? "", userId: user.id } });
    if (!subject) throw new Error("NOT_FOUND");
    return prisma.course.create({ data: { subjectId: subject.id, title } });
  });
}
