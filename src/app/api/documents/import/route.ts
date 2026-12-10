import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { titleFromFilename } from "@/lib/import";
import { readUpload } from "@/lib/uploadRequest";
import { jsonError } from "@/lib/api";
import type { Prisma } from "@prisma/client";

// POST /api/documents/import  multipart/form-data with a "file" field.
// Creates a new document owned by the current user from a .txt, .md or .docx file.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const upload = await readUpload(req);
  if (!upload.ok) return jsonError(400, upload.error);

  const doc = await db.document.create({
    data: {
      title: titleFromFilename(upload.value.name),
      content: upload.value.doc as Prisma.InputJsonValue,
      ownerId: user.id,
    },
    select: { id: true, title: true },
  });
  return NextResponse.json({ ...doc, skippedImages: upload.value.skippedImages }, { status: 201 });
}
