"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = "saved" | "dirty" | "saving" | "error";
type Patch = { title?: string; content?: unknown };

const DEBOUNCE_MS = 800;
const RETRY_MS = 3000;

/**
 * Debounced autosave. Changes are merged into one pending patch and sent with
 * PATCH /api/documents/:id. Only one request is in flight at a time; edits made
 * during a save are sent right after it. Network/5xx failures retry; 4xx
 * (validation, permission) failures stop and show the server's message.
 */
export function useAutosave(docId: string) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const pending = useRef<Patch>({});
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Lets flush schedule itself (retries, follow-up saves) without a self-reference.
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (inFlight.current || Object.keys(pending.current).length === 0) return;

    const body = pending.current;
    pending.current = {};
    inFlight.current = true;
    setStatus("saving");

    // "ok" | "retry" (network/5xx) | "rejected" (4xx: validation or permission)
    let outcome: "ok" | "retry" | "rejected" = "ok";
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        outcome = res.status >= 500 ? "retry" : "rejected";
        const msg = (await res.json().catch(() => null))?.error;
        setError(msg ?? `Save failed (${res.status}).`);
      }
    } catch {
      outcome = "retry"; // fetch only throws on network failure
      setError("Can't reach the server. Retrying…");
    } finally {
      inFlight.current = false;
    }

    if (outcome === "ok") {
      setError(null);
      setSavedAt(new Date());
      if (Object.keys(pending.current).length > 0) void flushRef.current(); // edits made while saving
      else setStatus("saved");
      return;
    }

    // Put the failed changes back, without overwriting newer edits.
    pending.current = { ...body, ...pending.current };
    setStatus("error");
    // Rejected saves are retried on the next edit (via queue), not in a loop.
    if (outcome === "retry") timer.current = setTimeout(() => flushRef.current(), RETRY_MS);
  }, [docId]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const queue = useCallback(
    (patch: Patch) => {
      pending.current = { ...pending.current, ...patch };
      setStatus("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, DEBOUNCE_MS);
    },
    [flush],
  );

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length > 0 || inFlight.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { status, error, savedAt, queue, flush };
}
