// Upload rules, safe to use in the browser (no parser dependencies).
import type { Result } from "@/lib/validation";

// File import: .txt and .md become a new editable document.
export const IMPORT_EXTENSIONS = [".txt", ".md", ".markdown"] as const;
export const IMPORT_MAX_BYTES = 1_000_000; // 1 MB

export function getExtension(filename: string): string {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i).toLowerCase();
}

/** Checks name, size and type before reading the file. */
export function validateImportFile(file: { name: string; size: number }): Result<null> {
  const ext = getExtension(file.name);
  if (!(IMPORT_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, error: "Unsupported file type. Upload a .txt or .md file." };
  }
  if (file.size === 0) return { ok: false, error: "That file is empty." };
  if (file.size > IMPORT_MAX_BYTES) return { ok: false, error: "File is too large. The limit is 1 MB." };
  return { ok: true, value: null };
}
