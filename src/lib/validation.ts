// Input validation shared by API routes. Pure functions so they can be unit tested.

export const TITLE_MAX = 200;
// Room for a few small embedded images, while each autosave stays well under
// Vercel's 4.5 MB request limit (the whole document is sent on every save).
export const CONTENT_MAX_BYTES = 2_500_000; // ~2.5 MB of editor JSON

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function validateTitle(input: unknown): Result<string> {
  if (typeof input !== "string") return { ok: false, error: "Title must be text." };
  const title = input.trim().replace(/\s+/g, " ");
  if (!title) return { ok: false, error: "Title can't be empty." };
  if (title.length > TITLE_MAX) return { ok: false, error: `Title must be ${TITLE_MAX} characters or fewer.` };
  return { ok: true, value: title };
}

/** Editor content must be a Tiptap/ProseMirror document: { type: "doc", content: [...] }. */
export function validateContent(input: unknown): Result<{ type: "doc"; content: unknown[] }> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Content must be a document object." };
  }
  const doc = input as { type?: unknown; content?: unknown };
  if (doc.type !== "doc" || !Array.isArray(doc.content)) {
    return { ok: false, error: "Content is not a valid editor document." };
  }
  if (JSON.stringify(doc).length > CONTENT_MAX_BYTES) {
    return { ok: false, error: "Document is too large to save (2.5 MB limit). Try removing some images." };
  }
  return { ok: true, value: doc as { type: "doc"; content: unknown[] } };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SHARE_ROLES = ["VIEWER", "EDITOR"] as const;

/** Body of POST /api/documents/:id/shares. Email is normalised to lower case. */
export function validateShareInput(input: unknown): Result<{ email: string; role: "VIEWER" | "EDITOR" }> {
  if (typeof input !== "object" || input === null) return { ok: false, error: "Invalid request." };
  const { email, role } = input as { email?: unknown; role?: unknown };
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (!SHARE_ROLES.includes(role as (typeof SHARE_ROLES)[number])) {
    return { ok: false, error: "Role must be Viewer or Editor." };
  }
  return { ok: true, value: { email: email.trim().toLowerCase(), role: role as "VIEWER" | "EDITOR" } };
}
