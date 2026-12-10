"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IMPORT_EXTENSIONS, validateImportFile } from "@/lib/importRules";

export function UploadButton() {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    const check = validateImportFile(file); // fast feedback; the server checks again
    if (!check.ok) return setError(check.error);

    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/documents/import", { method: "POST", body });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? `Upload failed (${res.status}).`);
      router.push(data.skippedImages > 0 ? `/docs/${data.id}?skippedImages=${data.skippedImages}` : `/docs/${data.id}`);
    } catch (e) {
      setError(e instanceof Error && e.name !== "TypeError" ? e.message : "Upload failed. Check your connection.");
      setBusy(false);
    } finally {
      if (input.current) input.current.value = ""; // allow re-selecting the same file
    }
  }

  return (
    <div className="flex flex-col items-end">
      <input
        ref={input}
        type="file"
        accept={[...IMPORT_EXTENSIONS, "text/plain", "text/markdown", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].join(",")}
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        title="Import a .txt or .md (max 1 MB) or .docx (max 4 MB) file as a new document"
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {busy ? "Importing…" : "Upload file"}
      </button>
      {error && (
        <p role="alert" className="mt-2 max-w-xs text-right text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
