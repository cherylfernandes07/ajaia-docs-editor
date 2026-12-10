import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentForUser, listShares } from "@/lib/documents";
import { roleAllows } from "@/lib/access";
import { validateShareInput } from "@/lib/validation";
import { jsonError } from "@/lib/api";

// POST /api/documents/:id/shares  body: { email, role: "VIEWER" | "EDITOR" }
// Grants access, or changes the role if the user already has access. Owner only.
export async function POST(req: Request, ctx: RouteContext<"/api/documents/[id]/shares">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please sign in again.");

  const { id } = await ctx.params;
  const found = await getDocumentForUser(id, user.id);
  if (!found) return jsonError(404, "Document not found.");
  if (!roleAllows(found.role, "share")) return jsonError(403, "Only the owner can share this document.");

  const input = validateShareInput(await req.json().catch(() => null));
  if (!input.ok) return jsonError(400, input.error);

  const target = await db.user.findUnique({ where: { email: input.value.email } });
  if (!target) return jsonError(404, `No user with the email ${input.value.email}.`);
  if (target.id === found.doc.ownerId) return jsonError(400, "The owner already has full access.");

  await db.documentShare.upsert({
    where: { documentId_userId: { documentId: id, userId: target.id } },
    create: { documentId: id, userId: target.id, role: input.value.role },
    update: { role: input.value.role },
  });
  return NextResponse.json({ shares: await listShares(id) });
}
