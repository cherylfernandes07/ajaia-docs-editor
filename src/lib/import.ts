import { marked } from "marked";
import mammoth from "mammoth";
import { generateJSON } from "@tiptap/html/server";
import { editorExtensions } from "@/lib/editorExtensions";
import { TITLE_MAX, type Result } from "@/lib/validation";
import { getExtension } from "@/lib/importRules";

export { IMPORT_EXTENSIONS, getExtension, validateImportFile } from "@/lib/importRules";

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

type EditorDoc = { type: "doc"; content: unknown[] };

/**
 * Converts HTML into editor JSON using the editor's own schema. Anything it
 * doesn't support (raw <script>, remote or SVG images, tables) is dropped, so the stored
 * document only ever contains formatting the editor can render.
 */
export function htmlToDoc(html: string): EditorDoc {
  return generateJSON(html || "<p></p>", editorExtensions) as EditorDoc;
}

/** Text files: .txt keeps paragraphs and line breaks, .md is parsed as Markdown. */
export function fileToDoc(filename: string, text: string): EditorDoc {
  return htmlToDoc(getExtension(filename) === ".txt" ? textToHtml(text) : markdownToHtml(text));
}

export const IMAGE_MAX_BYTES = 300_000; // per embedded image
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

/**
 * Word: mammoth maps Word styles (Heading 1, lists, bold...) to HTML.
 * Small PNG/JPEG/GIF/WebP images are embedded as data URIs; larger or other
 * images (e.g. EMF, SVG) are skipped and counted so the user can be told.
 */
export async function docxToHtml(buffer: Buffer): Promise<{ html: string; skippedImages: number }> {
  let skippedImages = 0;
  const result = await mammoth.convertToHtml(
    { buffer },
    {
      styleMap: ["u => u"], // mammoth ignores underline unless mapped
      convertImage: mammoth.images.imgElement(async (image) => {
        if (!IMAGE_TYPES.includes(image.contentType)) {
          skippedImages++;
          return { src: "" };
        }
        const base64 = await image.readAsBase64String();
        if (base64.length * 0.75 > IMAGE_MAX_BYTES) {
          skippedImages++;
          return { src: "" };
        }
        return { src: `data:${image.contentType};base64,${base64}` };
      }),
    },
  );
  return { html: result.value, skippedImages };
}

type Converted = { doc: EditorDoc; skippedImages: number };

/** Any supported upload (already validated by name and size) to editor JSON. */
export async function convertUpload(filename: string, bytes: ArrayBuffer): Promise<Result<Converted>> {
  if (getExtension(filename) === ".docx") {
    try {
      const { html, skippedImages } = await docxToHtml(Buffer.from(bytes));
      return { ok: true, value: { doc: htmlToDoc(html), skippedImages } };
    } catch {
      return { ok: false, error: "Couldn't read this .docx file. It may be damaged or not a Word document." };
    }
  }
  let text: string;
  try {
    // fatal: reject binary files (e.g. a renamed .pdf) instead of importing garbage.
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, error: "This file isn't valid UTF-8 text. Upload a plain .txt or .md file." };
  }
  return { ok: true, value: { doc: fileToDoc(filename, text), skippedImages: 0 } };
}
