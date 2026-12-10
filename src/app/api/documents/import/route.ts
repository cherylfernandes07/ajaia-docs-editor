import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { convertUpload, titleFromFilename, validateImportFile } from "@/lib/import";
import { validateContent } from "@/lib/validation";
import { jsonError } from "@/lib/api";
import type { Prisma } from "@prisma/client";

// POST /api/documents/import  multipart/form-data with a "file" field.
// Creates a new document owned by the current user from a .txt, .md or .docx file.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError(400, "Choose a file to upload.");

  const check = validateImportFile(file);
  if (!check.ok) return jsonError(400, check.error);

  const converted = await convertUpload(file.name, await file.arrayBuffer());
  if (!converted.ok) return jsonError(400, converted.error);

  const content = validateContent(converted.value.doc);
  if (!content.ok) return jsonError(400, content.error);

  const doc = await db.document.create({
    data: { title: titleFromFilename(file.name), content: content.value as Prisma.InputJsonValue, ownerId: user.id },
    select: { id: true, title: true },
  });
  return NextResponse.json({ ...doc, skippedImages: converted.value.skippedImages }, { status: 201 });
}
