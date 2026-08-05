"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { TABLE_SPECS, type AdminTable, type FieldSpec } from "@/lib/admin/spec";
import { useAdminAuth } from "../admin-auth";
import { Field, type Options } from "./fields";

type Doc = Record<string, unknown> & { _id: string };

/** Which other tables this table's selects need to offer choices from. */
function optionSourcesFor(fields: FieldSpec[]): Set<string> {
  const needed = new Set<string>();
  const walk = (specs: FieldSpec[]) => {
    for (const spec of specs) {
      if (spec.optionsFrom) needed.add(spec.optionsFrom);
      if (spec.item) walk(spec.item);
    }
  };
  walk(fields);
  return needed;
}

function label(table: AdminTable, doc: Record<string, unknown>) {
  const spec = TABLE_SPECS[table];
  const value = doc[spec.titleField];
  return typeof value === "string" && value ? value : "(untitled)";
}

function subtitle(table: AdminTable, doc: Record<string, unknown>) {
  return TABLE_SPECS[table]
    .subtitleFields.map((name) => doc[name])
    .filter((value) => value !== undefined && value !== null && value !== "")
    .join(" · ");
}

/** Drops keys the form cleared, plus Convex's own system fields. */
function cleaned(draft: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(draft)) {
    if (key === "_id" || key === "_creationTime" || key === "updatedAt") continue;
    if (value === undefined) continue;
    out[key] = value;
  }
  return out;
}

export function TableView({ table }: { table: AdminTable }) {
  const spec = TABLE_SPECS[table];
  const { token } = useAdminAuth();

  const rows = useQuery(api.admin.listTable, { token, table }) as
    | Doc[]
    | undefined;

  const needed = useMemo(() => optionSourcesFor(spec.fields), [spec.fields]);
  const roomRows = useQuery(
    api.admin.listTable,
    needed.has("rooms") && table !== "rooms" ? { token, table: "rooms" } : "skip",
  ) as Doc[] | undefined;
  const blockRows = useQuery(
    api.admin.listTable,
    needed.has("timeBlocks") && table !== "timeBlocks"
      ? { token, table: "timeBlocks" }
      : "skip",
  ) as Doc[] | undefined;
  const sourceRows = useQuery(
    api.admin.listTable,
    needed.has("sources") && table !== "sources"
      ? { token, table: "sources" }
      : "skip",
  ) as Doc[] | undefined;

  const insertDoc = useMutation(api.admin.insertDoc);
  const replaceDoc = useMutation(api.admin.replaceDoc);
  const removeDoc = useMutation(api.admin.removeDoc);
  const reorderDocs = useMutation(api.admin.reorderDocs);
  const duplicateEvent = useMutation(api.admin.duplicateEvent);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [query, setQuery] = useState("");
  const [rawMode, setRawMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const selected = rows?.find((row) => row._id === selectedId) ?? null;
  const [loadedId, setLoadedId] = useState<string | null>(null);

  // Load a document into the form when the selection changes. Later live
  // updates to the same document are left alone, so typing is never lost.
  if ((selected?._id ?? null) !== loadedId) {
    setLoadedId(selected?._id ?? null);
    setDraft(selected ? { ...selected } : null);
    setError(null);
    setSaved(false);
  }

  const visible = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      JSON.stringify(row).toLowerCase().includes(q),
    );
  }, [rows, query]);

  const options: Options = {
    rooms: (table === "rooms" ? rows : roomRows)?.map((row) => ({
      value: String(row.roomId),
      label: `${row.name_en} (${row.roomId})`,
    })) ?? [],
    timeBlocks: (table === "timeBlocks" ? rows : blockRows)?.map((row) => ({
      value: String(row.blockId),
      label: `${row.label} (${row.start}–${row.end})`,
    })) ?? [],
    sources: (table === "sources" ? rows : sourceRows)?.map((row) => ({
      value: String(row.sourceId),
      label: String(row.label ?? row.sourceId),
    })) ?? [],
    events:
      table === "events"
        ? (rows?.map((row) => ({
            value: String(row.eventId),
            label: String(row.title),
          })) ?? [])
        : [],
    venues: table === "venues"
      ? (rows?.map((row) => ({
          value: String(row.number),
          label: String(row.name),
        })) ?? [])
      : [],
  };

  const groups = useMemo(() => {
    const map = new Map<string, FieldSpec[]>();
    for (const field of spec.fields) {
      const group = field.group ?? "Fields";
      map.set(group, [...(map.get(group) ?? []), field]);
    }
    return [...map.entries()];
  }, [spec.fields]);

  async function save() {
    if (!draft || !selectedId) return;
    setError(null);
    try {
      await replaceDoc({ token, table, id: selectedId, doc: cleaned(draft) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  async function create() {
    setError(null);
    try {
      const id = await insertDoc({ token, table, doc: spec.defaults });
      setSelectedId(id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    setError(null);
    try {
      await removeDoc({ token, table, id });
      if (selectedId === id) setSelectedId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  async function move(id: string, delta: number) {
    if (!rows) return;
    const ids = rows.map((row) => row._id);
    const index = ids.indexOf(id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await reorderDocs({ token, table, ids });
  }

  const dirty =
    draft !== null &&
    selected !== null &&
    JSON.stringify(cleaned(draft)) !== JSON.stringify(cleaned(selected));

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <section className="lg:w-[380px] lg:shrink-0">
        <div className="flex max-h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-2xl border border-cop-line/30 bg-cop-base/60">
          <header className="border-b border-cop-line/30 px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">{spec.label}</h2>
              <span className="text-xs text-cop-muted tabular-nums">
                {rows?.length ?? "…"}
              </span>
              <button
                type="button"
                onClick={create}
                className="ml-auto rounded-full bg-cop-cyan px-3 py-1 text-xs font-bold text-cop-deep"
              >
                + New
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-cop-muted">
              {spec.description}
            </p>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter…"
              className="mt-2 w-full rounded-lg border border-cop-line/40 bg-cop-deep px-3 py-1.5 text-sm focus:border-cop-cyan focus:outline-none"
            />
          </header>

          <ul className="min-h-0 flex-1 divide-y divide-cop-line/20 overflow-y-auto">
            {visible.map((row) => (
              <li key={row._id}>
                <div
                  className={`flex items-start gap-2 px-3 py-2 ${
                    selectedId === row._id ? "bg-cop-raised/50" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(row._id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">
                        {label(table, row)}
                      </span>
                      {table === "events" && row.published !== true && (
                        <span className="shrink-0 rounded border border-cop-sand/60 px-1 text-[10px] font-bold text-cop-sand uppercase">
                          draft
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-cop-muted">
                      {subtitle(table, row)}
                    </span>
                  </button>

                  <span className="flex shrink-0 flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => move(row._id, -1)}
                      aria-label="Move up"
                      className="rounded border border-cop-line/40 px-1 text-[10px] text-cop-muted hover:text-cop-ink"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(row._id, 1)}
                      aria-label="Move down"
                      className="rounded border border-cop-line/40 px-1 text-[10px] text-cop-muted hover:text-cop-ink"
                    >
                      ↓
                    </button>
                  </span>
                </div>
              </li>
            ))}
            {rows && visible.length === 0 && (
              <li className="px-4 py-10 text-center text-xs text-cop-muted">
                Nothing matches “{query}”.
              </li>
            )}
          </ul>
        </div>
      </section>

      <section className="min-w-0 flex-1">
        {!draft || !selected ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-cop-line/30 bg-cop-base/60 text-sm text-cop-muted">
            Pick a {spec.singular} to edit, or create a new one.
          </div>
        ) : (
          <div className="rounded-2xl border border-cop-line/30 bg-cop-base/60">
            <header className="sticky top-8 z-20 flex flex-wrap items-center gap-2 rounded-t-2xl border-b border-cop-line/30 bg-cop-base/95 px-4 py-3 backdrop-blur">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold">
                  {label(table, draft)}
                </h2>
                <p className="text-[11px] text-cop-muted">
                  {table} · {selected._id}
                </p>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                {table === "events" && (
                  <>
                    <Link
                      href={`/session/${String(draft.eventId)}`}
                      target="_blank"
                      className="rounded-full border border-cop-line/40 px-3 py-1 text-xs font-semibold text-cop-cyan"
                    >
                      Preview ↗
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        const id = await duplicateEvent({
                          token,
                          id: selected._id,
                        });
                        setSelectedId(id);
                      }}
                      className="rounded-full border border-cop-line/40 px-3 py-1 text-xs font-semibold text-cop-muted hover:text-cop-ink"
                    >
                      Duplicate
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setRawMode((value) => !value)}
                  className="rounded-full border border-cop-line/40 px-3 py-1 text-xs font-semibold text-cop-muted hover:text-cop-ink"
                >
                  {rawMode ? "Form" : "JSON"}
                </button>
                <button
                  type="button"
                  onClick={() => remove(selected._id, label(table, selected))}
                  className="rounded-full border border-[#b8564b] px-3 py-1 text-xs font-semibold text-[#e08a80]"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={!dirty}
                  className="rounded-full bg-cop-cyan px-4 py-1 text-xs font-bold text-cop-deep disabled:opacity-40"
                >
                  {saved ? "Saved" : dirty ? "Save changes" : "Saved"}
                </button>
              </div>

              {error && (
                <p className="w-full rounded-lg border border-[#b8564b] bg-[#b8564b]/15 px-3 py-2 text-xs text-[#f0a99f]">
                  {error}
                </p>
              )}
            </header>

            <div className="px-4 py-4">
              {rawMode ? (
                <Field
                  spec={{ name: "doc", label: "Document", type: "json" }}
                  value={cleaned(draft)}
                  options={options}
                  onChange={(value) =>
                    setDraft(
                      value && typeof value === "object"
                        ? { ...(value as Record<string, unknown>), _id: selected._id }
                        : draft,
                    )
                  }
                />
              ) : (
                <div className="space-y-4">
                  {groups.map(([group, fields], index) => {
                    const open = openGroups[group] ?? index === 0;
                    return (
                      <section
                        key={group}
                        className="rounded-xl border border-cop-line/25"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGroups((current) => ({
                              ...current,
                              [group]: !open,
                            }))
                          }
                          className="flex w-full items-center gap-2 px-3 py-2 text-left"
                        >
                          <span className="text-xs font-bold tracking-wide text-cop-cyan-soft uppercase">
                            {group}
                          </span>
                          <span className="ml-auto text-xs text-cop-muted">
                            {open ? "−" : "+"}
                          </span>
                        </button>

                        {open && (
                          <div className="grid gap-3 border-t border-cop-line/20 px-3 py-3 sm:grid-cols-2">
                            {fields.map((field) => (
                              <div
                                key={field.name}
                                className={field.wide ? "sm:col-span-2" : ""}
                              >
                                <Field
                                  spec={field}
                                  value={draft[field.name]}
                                  options={options}
                                  onChange={(value) =>
                                    setDraft((current) => {
                                      const next = { ...(current ?? {}) };
                                      if (value === undefined)
                                        delete next[field.name];
                                      else next[field.name] = value;
                                      return next;
                                    })
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
