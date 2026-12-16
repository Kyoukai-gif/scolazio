import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-helpers";

const MAX_SIZE = 12 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  return withUser(async (user) => {
    const course = await prisma.course.findFirst({
      where: { id, subject: { userId: user.id } },
    });
    if (!course) throw new Error("NOT_FOUND");
    const form = await request.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) throw new Error("Aucun fichier reçu.");
    const saved = [];
    for (const file of files) {
      if (!ALLOWED.includes(file.type)) {
        throw new Error(`Format non accepté : ${file.name} (JPG, PNG ou PDF uniquement).`);
      }
      if (file.size > MAX_SIZE) {
        throw new Error(`Fichier trop volumineux (max 12 Mo) : ${file.name}`);
      }
      const dir = path.join(process.cwd(), "uploads", course.id);
      await mkdir(dir, { recursive: true });
      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const storagePath = path.join(dir, safeName);
      await writeFile(storagePath, Buffer.from(await file.arrayBuffer()));
      saved.push(
        await prisma.uploadedDocument.create({
          data: {
            courseId: course.id,
            fileName: file.name,
            mimeType: file.type,
            size: file.size,
            storagePath,
            status: "importé",
          },
        })
      );
    }
    return saved;
  });
}
