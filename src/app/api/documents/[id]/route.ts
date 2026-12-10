import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents";
import { roleAllows } from "@/lib/access";
import { validateContent, validateTitle } from "@/lib/validation";
import { jsonError } from "@/lib/api";
import type { Prisma } from "@prisma/client";

// PATCH /api/documents/:id  body: { title?: string, content?: TiptapJSON }
// Used by the editor's autosave and by renaming. Owners and editors only.
export async function PATCH(req: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const { id } = await ctx.params;
  const found = await getDocumentForUser(id, user.id);
  if (!found) return jsonError(404, "Document not found.");
  if (!roleAllows(found.role, "edit")) return jsonError(403, "You have view-only access to this document.");

  let body: { title?: unknown; content?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Request body must be JSON.");
  }

  const data: Prisma.DocumentUpdateInput = {};
  if (body.title !== undefined) {
    const title = validateTitle(body.title);
    if (!title.ok) return jsonError(400, title.error);
    data.title = title.value;
  }
  if (body.content !== undefined) {
    const content = validateContent(body.content);
    if (!content.ok) return jsonError(400, content.error);
    data.content = content.value as Prisma.InputJsonValue;
  }
  if (Object.keys(data).length === 0) return jsonError(400, "Nothing to update.");

  const doc = await db.document.update({
    where: { id },
    data,
    select: { id: true, title: true, updatedAt: true },
  });
  return NextResponse.json(doc);
}

// DELETE /api/documents/:id  Owner only.
export async function DELETE(_req: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const { id } = await ctx.params;
  const found = await getDocumentForUser(id, user.id);
  if (!found) return jsonError(404, "Document not found.");
  if (!roleAllows(found.role, "delete")) return jsonError(403, "Only the owner can delete this document.");

  await db.document.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
