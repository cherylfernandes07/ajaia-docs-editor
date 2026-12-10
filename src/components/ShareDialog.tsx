"use client";

import { useRef, useState } from "react";
import type { ShareEntry } from "@/lib/documents";

type Role = "VIEWER" | "EDITOR";

interface Props {
  docId: string;
  owner: { name: string; email: string };
  initialShares: ShareEntry[];
  /** Other users' emails, offered as suggestions (demo convenience). */
  suggestions: string[];
}

export function ShareDialog({ docId, owner, initialShares, suggestions }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shares, setShares] = useState(initialShares);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("EDITOR");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(url: string, init: RequestInit, success: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? `Something went wrong (${res.status}).`);
        return false;
      }
      setShares(data.shares);
      setNotice(success);
      return true;
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    const target = email.trim();
    if (!target) return setError("Enter an email address.");
    const ok = await call(
      `/api/documents/${docId}/shares`,
      { method: "POST", body: JSON.stringify({ email: target, role }) },
      `Shared with ${target}.`,
    );
    if (ok) setEmail("");
  }

  const changeRole = (s: ShareEntry, newRole: Role) =>
    call(
      `/api/documents/${docId}/shares`,
      { method: "POST", body: JSON.stringify({ email: s.email, role: newRole }) },
      `${s.name} can now ${newRole === "EDITOR" ? "edit" : "only view"}.`,
    );

  const remove = (s: ShareEntry) =>
    call(`/api/documents/${docId}/shares/${s.userId}`, { method: "DELETE" }, `Removed ${s.name}'s access.`);

  const available = suggestions.filter((e) => !shares.some((s) => s.email === e));

  return (
    <>
      <button
        onClick={() => dialog.current?.showModal()}
        className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
      >
        Share{shares.length > 0 && ` · ${shares.length}`}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="share-title"
        className="m-auto w-full max-w-lg rounded-xl p-0 shadow-xl backdrop:bg-slate-900/40"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()} // click outside closes
      >
        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="share-title" className="text-lg font-semibold">Share document</h2>
            <button onClick={() => dialog.current?.close()} aria-label="Close" className="text-slate-400 hover:text-slate-700">
              ✕
            </button>
          </div>

          <form onSubmit={onInvite} className="flex gap-2">
            <input
              type="email"
              list="share-suggestions"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Add people by email"
              aria-label="Email address"
              className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <datalist id="share-suggestions">
              {available.map((e) => (
                <option key={e} value={e} />
              ))}
            </datalist>
            <RoleSelect value={role} onChange={setRole} label="Role for new person" />
            <button
              disabled={busy}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Share
            </button>
          </form>

          <div aria-live="polite" className="min-h-6 pt-2 text-sm">
            {error && <p className="text-red-600">{error}</p>}
            {notice && !error && <p className="text-green-700">{notice}</p>}
          </div>

          <h3 className="mb-2 mt-2 text-sm font-medium text-slate-500">People with access</h3>
          <ul className="divide-y divide-slate-100">
            <li className="flex items-center justify-between py-2">
              <Person name={owner.name} email={owner.email} />
              <span className="text-sm text-slate-500">Owner</span>
            </li>
            {shares.map((s) => (
              <li key={s.userId} className="flex items-center justify-between gap-2 py-2">
                <Person name={s.name} email={s.email} />
                <div className="flex items-center gap-2">
                  <RoleSelect value={s.role} onChange={(r) => changeRole(s, r)} label={`Role for ${s.name}`} disabled={busy} />
                  <button
                    onClick={() => remove(s)}
                    disabled={busy}
                    className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {shares.length === 0 && <p className="py-2 text-sm text-slate-500">Only you can see this document.</p>}

          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <b>Editors</b> can change content and the title. <b>Viewers</b> can only read. Only the owner can share or delete.
          </p>
        </div>
      </dialog>
    </>
  );
}

function Person({ name, email }: { name: string; email: string }) {
  return (
    <span className="min-w-0">
      <span className="block truncate text-sm font-medium">{name}</span>
      <span className="block truncate text-xs text-slate-500">{email}</span>
    </span>
  );
}

function RoleSelect(props: { value: Role; onChange: (r: Role) => void; label: string; disabled?: boolean }) {
  return (
    <select
      value={props.value}
      onChange={(e) => props.onChange(e.target.value as Role)}
      aria-label={props.label}
      disabled={props.disabled}
      className="rounded-md border border-slate-300 bg-white px-2 py-2 text-sm"
    >
      <option value="EDITOR">Editor</option>
      <option value="VIEWER">Viewer</option>
    </select>
  );
}
