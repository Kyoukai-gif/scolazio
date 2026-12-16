import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/session";
import type { User } from "@prisma/client";

export async function withUser<T>(
  handler: (user: User) => Promise<T>
): Promise<NextResponse> {
  try {
    const user = await getOrCreateUser();
    const result = await handler(user);
    return NextResponse.json(result ?? { ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur inconnue";
    const status = message === "AI_NOT_CONFIGURED" ? 503 : message === "NOT_FOUND" ? 404 : 500;
    return NextResponse.json(
      { error: status === 503 ? "IA non configurée : ajoutez MISTRAL_API_KEY." : message },
      { status }
    );
  }
}

export async function ownedExam(userId: string, examId: string) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { path: true, subject: true, course: true },
  });
  if (!exam || exam.userId !== userId) throw new Error("NOT_FOUND");
  return exam;
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
