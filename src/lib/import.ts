import { marked } from "marked";
import { generateJSON } from "@tiptap/html/server";
import { editorExtensions } from "@/lib/editorExtensions";
import { TITLE_MAX } from "@/lib/validation";
import { getExtension } from "@/lib/importRules";

export { IMPORT_EXTENSIONS, IMPORT_MAX_BYTES, getExtension, validateImportFile } from "@/lib/importRules";

/** "Q3 plan.final.md" -> "Q3 plan.final" */
export function titleFromFilename(filename: string): string {
  const ext = getExtension(filename);
  const base = (ext ? filename.slice(0, -ext.length) : filename).replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return (base || "Imported document").slice(0, TITLE_MAX);
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Plain text: blank lines separate paragraphs, single newlines become line breaks. */
export function textToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function markdownToHtml(md: string): string {
  return marked.parse(md.replace(/\r\n?/g, "\n"), { async: false, gfm: true });
}

/**
 * Converts file text into editor JSON. Parsing through the editor schema drops
 * anything it doesn't support (raw <script>, images, tables), so the stored
 * document only ever contains formatting the editor can render.
 */
export function fileToDoc(filename: string, text: string) {
  const html = getExtension(filename) === ".txt" ? textToHtml(text) : markdownToHtml(text);
  const doc = generateJSON(html || "<p></p>", editorExtensions);
  return doc as { type: "doc"; content: unknown[] };
}
