"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Dashboard } from "@/app/components/dashboard";
import { EditProvider, type EditApi } from "@/app/components/edit-context";
import { useAdminAuth } from "./admin-auth";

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
  const report = (cause: unknown) =>
    setError(cause instanceof Error ? cause.message : String(cause));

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
    patchEvent: (id, patch) => {
      setError(null);
      patchDoc({ token, table: "events", id, patch }).catch(report);
    },
    patchSetting: (key, patch) => {
      setError(null);
      setSetting({
        token,
        key,
        value: { ...(data.settings[key] ?? {}), ...patch },
      }).catch(report);
    },
    createEvent: async () => {
      setError(null);
      try {
        const created = await createEventMutation({ token });
        return created.id;
      } catch (cause) {
        report(cause);
        return undefined;
      }
    },
    createRoom: async (name) => {
      setError(null);
      const roomId = `room_${Date.now().toString(36)}`;
      try {
        await insertDoc({
          token,
          table: "rooms",
          doc: {
            roomId,
            name_en: name,
            layout: null,
            capacity: null,
            venueNumber: null,
          },
        });
        return roomId;
      } catch (cause) {
        report(cause);
        return undefined;
      }
    },
    createBlock: async (label, start, end) => {
      setError(null);
      const blockId = `block_${Date.now().toString(36)}`;
      try {
        await insertDoc({
          token,
          table: "timeBlocks",
          doc: { blockId, label, start, end },
        });
        return blockId;
      } catch (cause) {
        report(cause);
        return undefined;
      }
    },
    deleteEvent: (id, title) => {
      if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) return;
      setError(null);
      removeDoc({ token, table: "events", id }).catch(report);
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
    </EditProvider>
  );
}
