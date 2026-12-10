import { describe, expect, it } from "vitest";
import { fileToDoc, titleFromFilename, validateImportFile } from "./import";

type Node = { type: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string }[]; content?: Node[] };
const nodeTypes = (doc: { content: unknown[] }) => (doc.content as Node[]).map((n) => n.type);
const allText = (n: Node): string => (n.text ?? "") + (n.content ?? []).map(allText).join("");

describe("validateImportFile", () => {
  it("accepts .txt, .md and .markdown regardless of case", () => {
    for (const name of ["a.txt", "b.md", "c.MARKDOWN", "Notes.TXT"]) {
      expect(validateImportFile({ name, size: 10 }).ok).toBe(true);
    }
  });
  it("rejects other types, empty files and files over 1 MB", () => {
    expect(validateImportFile({ name: "a.docx", size: 10 }).ok).toBe(false);
    expect(validateImportFile({ name: "noextension", size: 10 }).ok).toBe(false);
    expect(validateImportFile({ name: "a.md", size: 0 }).ok).toBe(false);
    expect(validateImportFile({ name: "a.md", size: 1_000_001 }).ok).toBe(false);
  });
});

describe("titleFromFilename", () => {
  it("drops the extension and tidies separators", () => {
    expect(titleFromFilename("Q3 launch_plan.md")).toBe("Q3 launch plan");
    expect(titleFromFilename("v1.2 notes.txt")).toBe("v1.2 notes");
    expect(titleFromFilename(".md")).toBe("Imported document");
  });
});

describe("fileToDoc", () => {
  it("converts Markdown structure and formatting into editor nodes", () => {
    const doc = fileToDoc("plan.md", "# Title\n\nSome **bold** and *italic*.\n\n- one\n- two\n\n1. first\n");
    expect(nodeTypes(doc)).toEqual(["heading", "paragraph", "bulletList", "orderedList"]);
    const [heading, para] = doc.content as Node[];
    expect(heading.attrs?.level).toBe(1);
    const bold = para.content?.find((n) => n.text === "bold");
    expect(bold?.marks).toEqual([{ type: "bold" }]);
  });

  it("strips HTML the editor does not support, such as scripts", () => {
    const doc = fileToDoc("x.md", "Hello\n\n<script>alert('xss')</script>\n");
    expect(JSON.stringify(doc)).not.toMatch(/script|alert/);
  });

  it("keeps plain text literally: paragraphs, line breaks, no HTML parsing", () => {
    const doc = fileToDoc("notes.txt", "line one\nline two\n\n<b>not bold</b> & more");
    const [p1, p2] = doc.content as Node[];
    expect(nodeTypes(doc)).toEqual(["paragraph", "paragraph"]);
    expect(p1.content?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);
    expect(allText(p2)).toBe("<b>not bold</b> & more");
    expect(p2.content?.[0].marks).toBeUndefined();
  });
});
