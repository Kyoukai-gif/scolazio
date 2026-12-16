import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

export async function GET() {
  return withUser(async (user) =>
    prisma.subject.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { courses: true, exams: true } } },
    })
  );
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = (await request.json()) as { name?: string; color?: string; icon?: string };
    const name = body.name?.trim();
    if (!name) throw new Error("Le nom de la matière est requis.");
    return prisma.subject.create({
      data: { userId: user.id, name, color: body.color ?? "#6D28D9", icon: body.icon ?? "book" },
    });
  });
}
