import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";
import { buildPath } from "@/lib/generator";
import { analyzeCourse, saveAnalysis } from "@/lib/analyze";
import type { QuestionPayload } from "@/lib/types";

export async function GET() {
  return withUser(async (user) =>
    prisma.exam.findMany({
      where: { userId: user.id },
      orderBy: [{ examDate: "asc" }, { createdAt: "desc" }],
      include: {
        subject: true,
        course: { include: { _count: { select: { documents: true } } } },
        path: true,
      },
    })
  );
}

export async function POST(request: Request) {
  return withUser(async (user) => {
    const body = (await request.json()) as {
      subjectId?: string;
      newSubjectName?: string;
      title?: string;
      schoolLevel?: string;
      targetGrade?: number;
      dailyMinutes?: number;
      examDate?: string | null;
      hardNotions?: string;
      lessonText?: string;
      courseId?: string;
    };

    const title = body.title?.trim();
    if (!title) throw new Error("Le nom du cours est requis.");

    let subjectId = body.subjectId;
    if (!subjectId && body.newSubjectName?.trim()) {
      const created = await prisma.subject.create({
        data: { userId: user.id, name: body.newSubjectName.trim() },
      });
      subjectId = created.id;
    }
    if (!subjectId) throw new Error("Choisissez ou créez une matière.");
    const subject = await prisma.subject.findFirst({ where: { id: subjectId, userId: user.id } });
    if (!subject) throw new Error("NOT_FOUND");

    let course = body.courseId
      ? await prisma.course.findFirst({
          where: { id: body.courseId, subject: { userId: user.id } },
          include: { documents: true },
        })
      : null;
    if (!course) {
      course = await prisma.course.create({
        data: { subjectId: subject.id, title },
        include: { documents: true },
      });
    }

    const lessonText = body.lessonText?.trim() ?? "";
    if (lessonText && lessonText !== course.rawText) {
      await prisma.course.update({ where: { id: course.id }, data: { rawText: lessonText } });
    }

    const exam = await prisma.exam.create({
      data: {
        userId: user.id,
        subjectId: subject.id,
        courseId: course.id,
        title,
        schoolLevel: body.schoolLevel ?? "3e",
        targetGrade: Math.min(21, Math.max(15, body.targetGrade ?? 17)),
        dailyMinutes: body.dailyMinutes ?? 20,
        hardNotions: body.hardNotions ?? "",
        examDate: body.examDate ? new Date(body.examDate) : null,
      },
    });

    const analysis = await analyzeCourse({
      courseId: course.id,
      courseTitle: title,
      subjectName: subject.name,
      schoolLevel: exam.schoolLevel,
      targetGrade: exam.targetGrade,
      hardNotions: exam.hardNotions,
      lessonText,
    });
    await saveAnalysis(course.id, analysis);

    const savedQuestions = await prisma.question.findMany({ where: { courseId: course.id } });
    const pathId = await buildPath({
      examId: exam.id,
      courseId: course.id,
      dailyMinutes: exam.dailyMinutes,
      targetGrade: exam.targetGrade,
      hardNotions: exam.hardNotions,
      structure: analysis.structure,
      questions: savedQuestions.map((q) => ({
        id: q.id,
        notion: q.notion,
        type: q.type as QuestionPayload["type"],
        prompt: q.prompt,
        choices: JSON.parse(q.choices),
        answer: q.answer,
        explanation: q.explanation,
        difficulty: q.difficulty as 1 | 2 | 3,
        sourceRef: q.sourceRef,
      })),
      generator: analysis.generator,
    });

    return {
      examId: exam.id,
      pathId,
      generator: analysis.generator,
      warning: analysis.warning,
      questionCount: analysis.questions.length,
    };
  });
}
