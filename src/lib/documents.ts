import "server-only";
import { db } from "@/lib/db";
import { getRole, type DocRole } from "@/lib/access";

export const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * Loads a document together with the user's role on it.
 * Returns null both when the document doesn't exist and when the user has no
 * access, so callers can't leak whether a document id exists.
 */
export async function getDocumentForUser(docId: string, userId: string) {
  const doc = await db.document.findUnique({
    where: { id: docId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: { include: { user: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!doc) return null;
  const role = getRole(userId, doc);
  if (!role) return null;
  return { doc, role: role as DocRole };
}

/** Dashboard data: documents the user owns and documents shared with them. */
export async function listDocumentsForUser(userId: string) {
  const [owned, shared] = await Promise.all([
    db.document.findMany({
      where: { ownerId: userId },
      select: { id: true, title: true, updatedAt: true, _count: { select: { shares: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    db.documentShare.findMany({
      where: { userId },
      select: {
        role: true,
        document: { select: { id: true, title: true, updatedAt: true, owner: { select: { name: true } } } },
      },
      orderBy: { document: { updatedAt: "desc" } },
    }),
  ]);
  return { owned, shared };
}

/** Share list as returned to the client (share dialog). */
export async function listShares(docId: string) {
  const shares = await db.documentShare.findMany({
    where: { documentId: docId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return shares.map((s) => ({ userId: s.userId, name: s.user.name, email: s.user.email, role: s.role }));
}
export type ShareEntry = Awaited<ReturnType<typeof listShares>>[number];
