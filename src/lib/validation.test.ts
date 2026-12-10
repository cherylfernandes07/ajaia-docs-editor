import { describe, expect, it } from "vitest";
import { TITLE_MAX, validateContent, validateShareInput, validateTitle } from "./validation";

describe("validateTitle", () => {
  it("trims and collapses whitespace", () => {
    expect(validateTitle("  Q3   plan \n")).toEqual({ ok: true, value: "Q3 plan" });
  });
  it("rejects empty, whitespace-only and non-string titles", () => {
    expect(validateTitle("").ok).toBe(false);
    expect(validateTitle("   ").ok).toBe(false);
    expect(validateTitle(42).ok).toBe(false);
  });
  it("enforces the maximum length", () => {
    expect(validateTitle("a".repeat(TITLE_MAX)).ok).toBe(true);
    expect(validateTitle("a".repeat(TITLE_MAX + 1)).ok).toBe(false);
  });
});

describe("validateContent", () => {
  it("accepts a Tiptap document", () => {
    expect(validateContent({ type: "doc", content: [{ type: "paragraph" }] }).ok).toBe(true);
  });
  it("rejects things that are not editor documents", () => {
    for (const bad of [null, "text", [], { type: "paragraph", content: [] }, { type: "doc" }]) {
      expect(validateContent(bad).ok).toBe(false);
    }
  });
  it("rejects documents over the size limit", () => {
    const huge = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x".repeat(1_100_000) }] }] };
    expect(validateContent(huge)).toEqual({ ok: false, error: expect.stringMatching(/too large/) });
  });
});

describe("validateShareInput", () => {
  it("normalises email case and whitespace", () => {
    expect(validateShareInput({ email: "  BOB@Ajaia.test ", role: "EDITOR" })).toEqual({
      ok: true,
      value: { email: "bob@ajaia.test", role: "EDITOR" },
    });
  });
  it("rejects bad emails and unknown roles", () => {
    expect(validateShareInput({ email: "not-an-email", role: "VIEWER" }).ok).toBe(false);
    expect(validateShareInput({ email: "bob@ajaia.test", role: "ADMIN" }).ok).toBe(false);
    expect(validateShareInput({ email: "bob@ajaia.test", role: "OWNER" }).ok).toBe(false);
    expect(validateShareInput(null).ok).toBe(false);
  });
});
