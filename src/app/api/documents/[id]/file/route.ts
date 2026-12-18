import { readFile } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const user = await getOrCreateUser();
  const doc = await prisma.uploadedDocument.findFirst({
    where: { id, course: { subject: { userId: user.id } } },
  });
  if (!doc) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(doc.storagePath);
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": doc.mimeType, "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response("File missing", { status: 410 });
  }
}
