import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fileToDoc, titleFromFilename, validateImportFile } from "@/lib/import";
import { validateContent } from "@/lib/validation";
import { jsonError } from "@/lib/api";
import type { Prisma } from "@prisma/client";

// POST /api/documents/import  multipart/form-data with a "file" field.
// Creates a new document owned by the current user from a .txt or .md file.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError(400, "Choose a file to upload.");

  const check = validateImportFile(file);
  if (!check.ok) return jsonError(400, check.error);

  let text: string;
  try {
    // fatal: reject binary files (e.g. a renamed .docx) instead of importing garbage.
    text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return jsonError(400, "This file isn't valid UTF-8 text. Upload a plain .txt or .md file.");
  }

  const content = validateContent(fileToDoc(file.name, text));
  if (!content.ok) return jsonError(400, content.error);

  const doc = await db.document.create({
    data: { title: titleFromFilename(file.name), content: content.value as Prisma.InputJsonValue, ownerId: user.id },
    select: { id: true, title: true },
  });
  return NextResponse.json(doc, { status: 201 });
}
