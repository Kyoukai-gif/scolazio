import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";
import { analyzeCourse, saveAnalysis } from "@/lib/analyze";

type Params = { params: Promise<{ id: string }> };

/**
 * Analyse un cours existant (utilisé pour régénérer un parcours).
 */
export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const body = (await request.json().catch(() => ({}))) as { lessonText?: string; targetGrade?: number };
    const course = await prisma.course.findFirst({
      where: { id, subject: { userId: user.id } },
      include: { subject: true },
    });
    if (!course) throw new Error("NOT_FOUND");

    const lessonText = body.lessonText?.trim() || course.rawText.trim();
    if (lessonText && lessonText !== course.rawText.trim()) {
      await prisma.course.update({ where: { id: course.id }, data: { rawText: lessonText } });
    }

    const analysis = await analyzeCourse({
      courseId: course.id,
      courseTitle: course.title,
      subjectName: course.subject.name,
      schoolLevel: "collège",
      targetGrade: body.targetGrade ?? 17,
      hardNotions: "",
      lessonText,
    });
    await saveAnalysis(course.id, analysis);

    return {
      generator: analysis.generator,
      warning: analysis.warning,
      structure: analysis.structure,
      questionCount: analysis.questions.length,
    };
  });
}
