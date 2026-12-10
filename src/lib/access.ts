// Single source of truth for document permissions.
// Pure functions (no DB access) so they are easy to unit test and reuse in
// pages, server actions and route handlers.

export type ShareRole = "VIEWER" | "EDITOR";
export type DocRole = "OWNER" | ShareRole;
export type DocAction = "read" | "edit" | "share" | "delete";

export interface AccessDoc {
  ownerId: string;
  shares: { userId: string; role: ShareRole }[];
}

/** The user's role on a document, or null if they have no access. */
export function getRole(userId: string | null | undefined, doc: AccessDoc): DocRole | null {
  if (!userId) return null;
  if (doc.ownerId === userId) return "OWNER";
  return doc.shares.find((s) => s.userId === userId)?.role ?? null;
}

const ALLOWED: Record<DocRole, readonly DocAction[]> = {
  OWNER: ["read", "edit", "share", "delete"],
  EDITOR: ["read", "edit"],
  VIEWER: ["read"],
};

export function roleAllows(role: DocRole | null, action: DocAction): boolean {
  return role !== null && ALLOWED[role].includes(action);
}

export function canAccess(userId: string | null | undefined, doc: AccessDoc, action: DocAction): boolean {
  return roleAllows(getRole(userId, doc), action);
}
