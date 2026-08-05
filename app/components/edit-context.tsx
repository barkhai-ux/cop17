"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Inline editing. The public site renders with editing disabled and never
 * loads a mutation; the admin route wraps the very same components in a
 * provider that writes each change straight to Convex.
 */
/** What the editor is told about the last write: nothing yet, in flight, done, failed. */
export type SaveState = "idle" | "saving" | "saved" | "error";

export type EditApi = {
  enabled: boolean;
  /** Patches one event document by its Convex id. */
  patchEvent: (id: string, patch: Record<string, unknown>) => void;
  /** Merges a patch into one `settings` row's value. */
  patchSetting: (key: string, patch: Record<string, unknown>) => void;
  /** Adds a blank session and returns its `eventId`. */
  createEvent: () => Promise<string | undefined>;
  deleteEvent: (id: string, title: string) => void;
  /** Adds a room typed into the room box; resolves to its `roomId`. */
  createRoom: (name: string) => Promise<string | undefined>;
  /** Adds a time block typed into the block box; resolves to its `blockId`. */
  createBlock: (
    label: string,
    start: string,
    end: string,
  ) => Promise<string | undefined>;
  error: string | null;
  /** Whether the last change has reached the server, for the status pill. */
  saveState: SaveState;
};

const DISABLED: EditApi = {
  enabled: false,
  patchEvent: () => {},
  patchSetting: () => {},
  createEvent: async () => undefined,
  deleteEvent: () => {},
  createRoom: async () => undefined,
  createBlock: async () => undefined,
  error: null,
  saveState: "idle",
};

const EditContext = createContext<EditApi>(DISABLED);

export function useEdit() {
  return useContext(EditContext);
}

export function EditProvider({
  value,
  children,
}: {
  value: EditApi;
  children: ReactNode;
}) {
  return <EditContext.Provider value={value}>{children}</EditContext.Provider>;
}
