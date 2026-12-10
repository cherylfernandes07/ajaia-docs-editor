import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentForUser, listShares } from "@/lib/documents";
import { roleAllows } from "@/lib/access";
import { jsonError } from "@/lib/api";

// DELETE /api/documents/:id/shares/:userId  Removes a user's access. Owner only.
export async function DELETE(_req: Request, ctx: RouteContext<"/api/documents/[id]/shares/[userId]">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const { id, userId } = await ctx.params;
  const found = await getDocumentForUser(id, user.id);
  if (!found) return jsonError(404, "Document not found.");
  if (!roleAllows(found.role, "share")) return jsonError(403, "Only the owner can change sharing.");

  // deleteMany: removing someone who no longer has access is a no-op, not an error.
  await db.documentShare.deleteMany({ where: { documentId: id, userId } });
  return NextResponse.json({ shares: await listShares(id) });
}
