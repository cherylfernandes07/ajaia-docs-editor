import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents";
import { roleAllows } from "@/lib/access";
import { readUpload } from "@/lib/uploadRequest";
import { jsonError } from "@/lib/api";

// POST /api/documents/:id/import  multipart/form-data with a "file" field.
// Converts a file for insertion into an existing document. Owners and editors
// only. Nothing is saved here: the editor inserts the content at the cursor and
// autosave persists it (so it's also undoable with Ctrl+Z).
export async function POST(req: Request, ctx: RouteContext<"/api/documents/[id]/import">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const { id } = await ctx.params;
  const found = await getDocumentForUser(id, user.id);
  if (!found) return jsonError(404, "Document not found.");
  if (!roleAllows(found.role, "edit")) return jsonError(403, "You have view-only access to this document.");

  const upload = await readUpload(req);
  if (!upload.ok) return jsonError(400, upload.error);

  return NextResponse.json({ content: upload.value.doc.content, skippedImages: upload.value.skippedImages });
}
