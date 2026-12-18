import { unlink } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const doc = await prisma.uploadedDocument.findFirst({
      where: { id, course: { subject: { userId: user.id } } },
    });
    if (!doc) throw new Error("NOT_FOUND");
    await prisma.uploadedDocument.delete({ where: { id: doc.id } });
    await unlink(doc.storagePath).catch(() => {});
    return { ok: true };
  });
}
