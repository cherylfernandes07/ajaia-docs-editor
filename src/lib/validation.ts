// Input validation shared by API routes. Pure functions so they can be unit tested.

export const TITLE_MAX = 200;
export const CONTENT_MAX_BYTES = 1_000_000; // ~1 MB of editor JSON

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
    return { ok: false, error: "Document is too large to save (1 MB limit)." };
  }
  return { ok: true, value: doc as { type: "doc"; content: unknown[] } };
}
