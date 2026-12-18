import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const subject = await prisma.subject.findFirst({
      where: { id, userId: user.id },
      include: {
        courses: { orderBy: { createdAt: "desc" }, include: { documents: true, exams: true } },
        exams: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!subject) throw new Error("NOT_FOUND");
    return subject;
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const body = (await request.json()) as { name?: string; color?: string; icon?: string };
    const subject = await prisma.subject.findFirst({ where: { id, userId: user.id } });
    if (!subject) throw new Error("NOT_FOUND");
    return prisma.subject.update({
      where: { id },
      data: {
        ...(body.name ? { name: body.name.trim() } : {}),
        ...(body.color ? { color: body.color } : {}),
        ...(body.icon ? { icon: body.icon } : {}),
      },
    });
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const subject = await prisma.subject.findFirst({ where: { id, userId: user.id } });
    if (!subject) throw new Error("NOT_FOUND");
    await prisma.subject.delete({ where: { id } });
    return { ok: true };
  });
}
