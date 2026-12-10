import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { convertUpload, fileToDoc, htmlToDoc, titleFromFilename, validateImportFile } from "./import";

type Node = { type: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string }[]; content?: Node[] };
const nodeTypes = (doc: { content: unknown[] }) => (doc.content as Node[]).map((n) => n.type);
const allText = (n: Node): string => (n.text ?? "") + (n.content ?? []).map(allText).join("");

describe("validateImportFile", () => {
  it("accepts .txt, .md, .markdown and .docx regardless of case", () => {
    for (const name of ["a.txt", "b.md", "c.MARKDOWN", "Notes.TXT", "Brief.DOCX"]) {
      expect(validateImportFile({ name, size: 10 }).ok).toBe(true);
    }
  });
  it("rejects other types, empty files and oversized files", () => {
    expect(validateImportFile({ name: "a.pdf", size: 10 }).ok).toBe(false);
    expect(validateImportFile({ name: "a.doc", size: 10 }).ok).toBe(false);
    expect(validateImportFile({ name: "noextension", size: 10 }).ok).toBe(false);
    expect(validateImportFile({ name: "a.md", size: 0 }).ok).toBe(false);
    expect(validateImportFile({ name: "a.md", size: 1_000_001 }).ok).toBe(false);
  });
  it("allows larger .docx files (zipped, often with images) up to 4 MB", () => {
    expect(validateImportFile({ name: "a.docx", size: 3_000_000 }).ok).toBe(true);
    expect(validateImportFile({ name: "a.docx", size: 4_000_001 }).ok).toBe(false);
  });
});

describe("titleFromFilename", () => {
  it("drops the extension and tidies separators", () => {
    expect(titleFromFilename("Q3 launch_plan.md")).toBe("Q3 launch plan");
    expect(titleFromFilename("v1.2 notes.txt")).toBe("v1.2 notes");
    expect(titleFromFilename(".md")).toBe("Imported document");
  });
});

describe("image safety", () => {
  const png = "data:image/png;base64,iVBORw0KGgo=";
  it("keeps embedded raster images", () => {
    expect(nodeTypes(htmlToDoc(`<img src="${png}">`))).toEqual(["image"]);
  });
  it("drops remote, SVG and script images", () => {
    for (const src of ["https://tracker.example/pixel.png", "data:image/svg+xml;base64,PHN2Zz4=", "javascript:alert(1)"]) {
      expect(JSON.stringify(htmlToDoc(`<p>x</p><img src="${src}">`))).not.toMatch(/image/);
    }
  });
  it("drops remote images written in Markdown", () => {
    expect(JSON.stringify(fileToDoc("a.md", "![x](https://tracker.example/p.png)"))).not.toMatch(/tracker/);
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

describe("convertUpload", () => {
  const toArrayBuffer = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

  it("converts a Word document's headings, formatting and lists", async () => {
    // Fixture built with real Word styles: Heading 1/2, bold/italic/underline runs, bullet + numbered lists.
    const fixture = readFileSync(fileURLToPath(new URL("./__fixtures__/sample.docx", import.meta.url)));
    const result = await convertUpload("sample.docx", toArrayBuffer(fixture));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { doc, skippedImages } = result.value;
    expect(skippedImages).toBe(0);
    expect(nodeTypes(doc)).toEqual(["heading", "paragraph", "heading", "bulletList", "orderedList"]);
    const [h1, para] = doc.content as Node[];
    expect(h1.attrs?.level).toBe(1);
    expect(allText(h1)).toBe("Project Brief");
    const marksOf = (text: string) => para.content?.find((n) => n.text === text)?.marks;
    expect(marksOf("bold")).toEqual([{ type: "bold" }]);
    expect(marksOf("italic")).toEqual([{ type: "italic" }]);
    expect(marksOf("underlined")).toEqual([{ type: "underline" }]);
  });

  it("embeds small PNG images and skips unsupported ones (counting them)", async () => {
    // Fixture: one 8x8 PNG (kept) and one EMF vector image (skipped).
    const fixture = readFileSync(fileURLToPath(new URL("./__fixtures__/images.docx", import.meta.url)));
    const result = await convertUpload("images.docx", toArrayBuffer(fixture));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const images = (result.value.doc.content as Node[]).filter((n) => n.type === "image");
    expect(images).toHaveLength(1);
    expect(String(images[0].attrs?.src)).toMatch(/^data:image\/png;base64,/);
    expect(result.value.skippedImages).toBe(1);
  });

  it("rejects a file that is not really a .docx", async () => {
    const result = await convertUpload("fake.docx", toArrayBuffer(Buffer.from("just some text")));
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/Couldn't read this .docx/) });
  });

  it("rejects binary data disguised as a text file", async () => {
    const result = await convertUpload("fake.txt", new Uint8Array([0xff, 0xfe, 0x00, 0x41]).buffer);
    expect(result.ok).toBe(false);
  });
});
