"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Dashboard } from "@/app/components/dashboard";
import {
  EditProvider,
  type EditApi,
  type SaveState,
} from "@/app/components/edit-context";
import { useAdminAuth } from "./admin-auth";

/** How long "All changes saved" stays up before the pill fades back out. */
const SAVED_MS = 2500;

/**
 * Edits are written the moment a field loses focus, which otherwise happens in
 * complete silence. This corner pill is the receipt.
 */
function SaveStatus({ state }: { state: SaveState }) {
  if (state === "idle") return null;

  const label =
    state === "saving"
      ? "Saving…"
      : state === "saved"
        ? "All changes saved"
        : "Not saved — see the message above";

  return (
    <p
      role="status"
      aria-live="polite"
      className={`fixed right-4 bottom-4 z-50 rounded-full px-3 py-1.5 text-xs font-semibold shadow-lg lg:right-6 ${
        state === "error"
          ? "border border-[#b8564b] bg-[#b8564b]/90 text-cop-ink"
          : "bg-cop-cyan text-cop-deep"
      }`}
    >
      {label}
    </p>
  );
}

/**
 * The admin route is the site itself. Drafts are visible, every string is
 * editable in place, and each edit is written to Convex as it is made.
 */
export default function AdminPage() {
  const { token } = useAdminAuth();
  const data = useQuery(api.admin.getProgram, { token });

  const patchDoc = useMutation(api.admin.patchDoc);
  const insertDoc = useMutation(api.admin.insertDoc);
  const setSetting = useMutation(api.admin.setSetting);
  const createEventMutation = useMutation(api.admin.createEvent);
  const removeDoc = useMutation(api.admin.removeDoc);

  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  /** Writes still in flight; the pill only settles when the last one lands. */
  const pending = useRef(0);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  /**
   * Follows one write, so an edit that looks silent gets an answer either way.
   * Failures resolve to `undefined` rather than rejecting — every caller here
   * treats a missing value as "nothing was created".
   */
  const track = useCallback(<T,>(work: Promise<T>): Promise<T | undefined> => {
    pending.current += 1;
    setSaveState("saving");
    setError(null);
    return work.then(
      (value) => {
        pending.current -= 1;
        if (pending.current === 0) {
          setSaveState("saved");
          if (savedTimer.current) clearTimeout(savedTimer.current);
          savedTimer.current = setTimeout(() => setSaveState("idle"), SAVED_MS);
        }
        return value;
      },
      (cause: unknown) => {
        pending.current -= 1;
        setSaveState("error");
        setError(cause instanceof Error ? cause.message : String(cause));
        return undefined;
      },
    );
  }, []);

  if (!data) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center">
        <p className="text-sm text-cop-muted">Loading the programme…</p>
      </div>
    );
  }

  const edit: EditApi = {
    enabled: true,
    error,
    saveState,
    patchEvent: (id, patch) => {
      void track(patchDoc({ token, table: "events", id, patch }));
    },
    patchSetting: (key, patch) => {
      void track(
        setSetting({
          token,
          key,
          value: { ...(data.settings[key] ?? {}), ...patch },
        }),
      );
    },
    createEvent: async () => {
      const created = await track(createEventMutation({ token }));
      // The dashboard selects by `eventId`, not by the Convex document id.
      return created?.eventId;
    },
    createRoom: async (name) => {
      const roomId = `room_${Date.now().toString(36)}`;
      const done = await track(
        insertDoc({
          token,
          table: "rooms",
          doc: {
            roomId,
            name_en: name,
            layout: null,
            capacity: null,
            venueNumber: null,
          },
        }),
      );
      return done === undefined ? undefined : roomId;
    },
    createBlock: async (label, start, end) => {
      const blockId = `block_${Date.now().toString(36)}`;
      const done = await track(
        insertDoc({
          token,
          table: "timeBlocks",
          doc: { blockId, label, start, end },
        }),
      );
      return done === undefined ? undefined : blockId;
    },
    deleteEvent: (id, title) => {
      if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) return;
      void track(removeDoc({ token, table: "events", id }));
    },
  };

  return (
    <EditProvider value={edit}>
      {error && (
        <div className="sticky top-9 z-40 mx-auto max-w-[1600px] px-4 lg:px-6">
          <p className="mt-2 rounded-lg border border-[#b8564b] bg-[#b8564b]/20 px-3 py-2 text-xs text-[#f0a99f]">
            {error}
          </p>
        </div>
      )}
      <Dashboard data={data} />
      <SaveStatus state={saveState} />
    </EditProvider>
  );
}
