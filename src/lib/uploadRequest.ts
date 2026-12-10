import "server-only";
import { convertUpload, validateImportFile } from "@/lib/import";
import { validateContent, type Result } from "@/lib/validation";

/**
 * Reads the "file" field of a multipart upload, validates it and converts it to
 * editor JSON. Shared by "upload as new document" and "import into document".
 */
export async function readUpload(req: Request): Promise<
  Result<{ name: string; doc: { type: "doc"; content: unknown[] }; skippedImages: number }>
> {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Choose a file to upload." };

  const check = validateImportFile(file);
  if (!check.ok) return check;

  const converted = await convertUpload(file.name, await file.arrayBuffer());
  if (!converted.ok) return converted;

  const content = validateContent(converted.value.doc);
  if (!content.ok) return content;

  return { ok: true, value: { name: file.name, doc: content.value, skippedImages: converted.value.skippedImages } };
}
