"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import { editorExtensions } from "@/lib/editorExtensions";
import { useAutosave, type SaveStatus } from "./useAutosave";
import type { DocRole } from "@/lib/access";
import { CONTENT_MAX_BYTES, TITLE_MAX } from "@/lib/validation";
import { IMPORT_EXTENSIONS, validateImportFile } from "@/lib/importRules";

type Notice = { kind: "info" | "error"; text: string };

interface Props {
  docId: string;
  initialTitle: string;
  initialContent: JSONContent;
  role: DocRole;
  ownerName: string;
  shareSlot?: React.ReactNode;
  importNotice?: string;
}

export function DocumentEditor({ docId, initialTitle, initialContent, role, ownerName, shareSlot, importNotice }: Props) {
  const [notice, setNotice] = useState<Notice | undefined>(importNotice ? { kind: "info", text: importNotice } : undefined);
  // Has the user placed a cursor yet? If not, imports go at the end of the document.
  const hasFocused = useRef(false);
  const canEdit = role === "OWNER" || role === "EDITOR";
  const { status, error, queue, flush } = useAutosave(docId);
  const [title, setTitle] = useState(initialTitle);
  const [lastGoodTitle, setLastGoodTitle] = useState(initialTitle);
  const [titleError, setTitleError] = useState<string | null>(null);

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialContent,
    editable: canEdit,
    immediatelyRender: false, // avoid SSR hydration mismatch
    editorProps: {
      attributes: { class: "doc-content", "aria-label": "Document content" },
    },
    onUpdate: ({ editor }) => queue({ content: editor.getJSON() }),
    onFocus: () => {
      hasFocused.current = true;
    },
  });

  function onTitleChange(value: string) {
    setTitle(value);
    const trimmed = value.trim();
    if (!trimmed) {
      setTitleError("Title can't be empty.");
      return;
    }
    setTitleError(null);
    setLastGoodTitle(trimmed);
    queue({ title: trimmed });
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link href="/" className="text-sm text-blue-600 hover:underline">
            ← All documents
          </Link>
          {canEdit ? (
            <input
              value={title}
              maxLength={TITLE_MAX}
              onChange={(e) => onTitleChange(e.target.value)}
              onBlur={() => {
                if (!title.trim()) {
                  setTitle(lastGoodTitle);
                  setTitleError(null);
                }
                void flush();
              }}
              aria-label="Document title"
              aria-invalid={!!titleError}
              className="mt-2 block w-full rounded-md border border-transparent bg-transparent px-1 text-2xl font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white"
            />
          ) : (
            <h1 className="mt-2 px-1 text-2xl font-semibold">{title}</h1>
          )}
          {titleError && <p className="mt-1 px-1 text-sm text-red-600">{titleError}</p>}
          <p className="mt-1 px-1 text-xs text-slate-500">
            {role === "OWNER" ? "You own this document" : `Owned by ${ownerName}`}
            {role === "VIEWER" && " · You can view but not edit"}
          </p>
        </div>
        <div className="flex items-center gap-2 pt-7">
          {canEdit ? (
            <SaveIndicator status={status} error={error} />
          ) : (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">View only</span>
          )}
          {shareSlot}
          {role === "OWNER" && <DeleteButton docId={docId} />}
        </div>
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`mb-3 flex items-start justify-between gap-3 rounded-md border px-4 py-2 text-sm ${
            notice.kind === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(undefined)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        {canEdit && editor && (
          <Toolbar editor={editor} docId={docId} onNotice={setNotice} atCursor={() => hasFocused.current} />
        )}
        <div className="px-8 py-6 sm:px-12">
          {editor ? <EditorContent editor={editor} /> : <div className="h-64 animate-pulse rounded bg-slate-100" />}
        </div>
      </div>
    </div>
  );
}

function SaveIndicator({ status, error }: { status: SaveStatus; error: string | null }) {
  const map: Record<SaveStatus, { text: string; cls: string }> = {
    saved: { text: "All changes saved", cls: "text-slate-500" },
    dirty: { text: "Unsaved changes…", cls: "text-slate-500" },
    saving: { text: "Saving…", cls: "text-slate-500" },
    error: { text: error ?? "Couldn't save", cls: "text-red-600" },
  };
  const { text, cls } = map[status];
  return (
    <span role="status" aria-live="polite" className={`text-sm ${cls}`}>
      {text}
    </span>
  );
}

function DeleteButton({ docId }: { docId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this document for everyone? This can't be undone.")) return;
    setBusy(true);
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      setBusy(false);
      alert((await res.json().catch(() => null))?.error ?? "Couldn't delete the document.");
    }
  }

  return (
    <button
      onClick={onDelete}
      disabled={busy}
      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
    >
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}

interface ToolbarProps {
  editor: Editor;
  docId: string;
  onNotice: (n: Notice | undefined) => void;
  atCursor: () => boolean;
}

function Toolbar({ editor, docId, onNotice, atCursor }: ToolbarProps) {
  // Re-render the toolbar only when the active formatting changes.
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  const blockValue = s.h1 ? "h1" : s.h2 ? "h2" : s.h3 ? "h3" : "p";

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-14 z-[5] flex flex-wrap items-center gap-1 rounded-t-lg border-b border-slate-200 bg-slate-50 px-2 py-1.5"
    >
      <Btn label="Undo (Ctrl+Z)" onClick={() => chain().undo().run()} disabled={!s.canUndo}>↶</Btn>
      <Btn label="Redo (Ctrl+Shift+Z)" onClick={() => chain().redo().run()} disabled={!s.canRedo}>↷</Btn>
      <Sep />
      <select
        aria-label="Text style"
        value={blockValue}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "p") chain().setParagraph().run();
          else chain().setHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run();
        }}
        className="h-8 rounded border border-slate-300 bg-white px-2 text-sm"
      >
        <option value="p">Normal text</option>
        <option value="h1">Heading 1</option>
        <option value="h2">Heading 2</option>
        <option value="h3">Heading 3</option>
      </select>
      <Sep />
      <Btn label="Bold (Ctrl+B)" active={s.bold} onClick={() => chain().toggleBold().run()}>
        <b>B</b>
      </Btn>
      <Btn label="Italic (Ctrl+I)" active={s.italic} onClick={() => chain().toggleItalic().run()}>
        <i className="font-serif">I</i>
      </Btn>
      <Btn label="Underline (Ctrl+U)" active={s.underline} onClick={() => chain().toggleUnderline().run()}>
        <u>U</u>
      </Btn>
      <Sep />
      <Btn label="Bulleted list" active={s.bullet} onClick={() => chain().toggleBulletList().run()}>
        • List
      </Btn>
      <Btn label="Numbered list" active={s.ordered} onClick={() => chain().toggleOrderedList().run()}>
        1. List
      </Btn>
      <Sep />
      <ImportIntoDoc editor={editor} docId={docId} onNotice={onNotice} atCursor={atCursor} />
    </div>
  );
}

/** Inserts a .docx/.md/.txt file's content at the cursor (or at the end if none). */
function ImportIntoDoc({ editor, docId, onNotice, atCursor }: ToolbarProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    onNotice(undefined);
    const check = validateImportFile(file);
    if (!check.ok) return onNotice({ kind: "error", text: check.error });

    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/documents/${docId}/import`, { method: "POST", body });
      const data = await res.json().catch(() => null);
      if (!res.ok) return onNotice({ kind: "error", text: data?.error ?? `Import failed (${res.status}).` });

      // Check the combined size first, so an import never leads to a failed save.
      const combined = JSON.stringify(editor.getJSON()).length + JSON.stringify(data.content).length;
      if (combined > CONTENT_MAX_BYTES) {
        return onNotice({ kind: "error", text: "This file would make the document too large to save (2.5 MB limit)." });
      }

      // One transaction: autosave picks it up, and Ctrl+Z undoes the whole import.
      const chain = atCursor() ? editor.chain().focus() : editor.chain().focus("end");
      chain.insertContent(data.content).run();

      const skipped: number = data.skippedImages ?? 0;
      onNotice({
        kind: "info",
        text:
          `Imported ${file.name}.` +
          (skipped > 0 ? ` ${skipped} image${skipped === 1 ? " was" : "s were"} not imported (PNG, JPEG, GIF or WebP up to 300 KB only).` : ""),
      });
    } catch {
      onNotice({ kind: "error", text: "Import failed. Check your connection and try again." });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        className="hidden"
        accept={[...IMPORT_EXTENSIONS, "text/plain", "text/markdown", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].join(",")}
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <Btn
        label="Import a .docx, .md or .txt file at the cursor"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? "Importing…" : "⤓ Import file"}
      </Btn>
    </>
  );
}

function Btn(props: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      aria-pressed={props.active}
      disabled={props.disabled}
      onMouseDown={(e) => e.preventDefault()} // keep editor selection
      onClick={props.onClick}
      className={`h-8 min-w-8 rounded px-2 text-sm hover:bg-slate-200 disabled:opacity-40 disabled:hover:bg-transparent ${
        props.active ? "bg-blue-100 text-blue-800" : "text-slate-700"
      }`}
    >
      {props.children}
    </button>
  );
}

function Sep() {
  return <span aria-hidden className="mx-1 h-5 w-px bg-slate-300" />;
}
