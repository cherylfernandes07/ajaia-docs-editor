import { describe, expect, it } from "vitest";
import { canAccess, getRole, type AccessDoc, type DocAction } from "./access";

const doc: AccessDoc = {
  ownerId: "alice",
  shares: [
    { userId: "bob", role: "EDITOR" },
    { userId: "carol", role: "VIEWER" },
  ],
};

describe("getRole", () => {
  it("identifies owner, editor, viewer and strangers", () => {
    expect(getRole("alice", doc)).toBe("OWNER");
    expect(getRole("bob", doc)).toBe("EDITOR");
    expect(getRole("carol", doc)).toBe("VIEWER");
    expect(getRole("dave", doc)).toBeNull();
  });

  it("treats a missing user as no access", () => {
    expect(getRole(null, doc)).toBeNull();
    expect(getRole(undefined, doc)).toBeNull();
    expect(getRole("", doc)).toBeNull();
  });
});

describe("canAccess permission matrix", () => {
  // user -> [read, edit, share, delete]
  const matrix: Record<string, [boolean, boolean, boolean, boolean]> = {
    alice: [true, true, true, true], // owner
    bob: [true, true, false, false], // editor
    carol: [true, false, false, false], // viewer
    dave: [false, false, false, false], // no access
  };
  const actions: DocAction[] = ["read", "edit", "share", "delete"];

  for (const [user, expected] of Object.entries(matrix)) {
    actions.forEach((action, i) => {
      it(`${user} ${expected[i] ? "can" : "cannot"} ${action}`, () => {
        expect(canAccess(user, doc, action)).toBe(expected[i]);
      });
    });
  }

  it("ownership wins even if the owner also appears in shares", () => {
    const odd: AccessDoc = { ownerId: "alice", shares: [{ userId: "alice", role: "VIEWER" }] };
    expect(canAccess("alice", odd, "delete")).toBe(true);
  });
});
