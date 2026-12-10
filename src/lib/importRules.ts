// Upload rules, safe to use in the browser (no parser dependencies).
import type { Result } from "@/lib/validation";

// File import: .txt, .md and .docx become a new editable document.
export const IMPORT_EXTENSIONS = [".txt", ".md", ".markdown", ".docx"] as const;
export const TEXT_MAX_BYTES = 1_000_000; // 1 MB for .txt/.md
// .docx is zipped and often holds images we discard; Vercel caps request bodies at 4.5 MB.
export const DOCX_MAX_BYTES = 4_000_000; // 4 MB

export function getExtension(filename: string): string {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i).toLowerCase();
}

/** Checks name, size and type before reading the file. */
export function validateImportFile(file: { name: string; size: number }): Result<null> {
  const ext = getExtension(file.name);
  if (!(IMPORT_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, error: "Unsupported file type. Upload a .txt, .md or .docx file." };
  }
  if (file.size === 0) return { ok: false, error: "That file is empty." };
  const [max, label] = ext === ".docx" ? [DOCX_MAX_BYTES, "4 MB for .docx"] : [TEXT_MAX_BYTES, "1 MB for text files"];
  if (file.size > max) return { ok: false, error: `File is too large. The limit is ${label}.` };
  return { ok: true, value: null };
}
