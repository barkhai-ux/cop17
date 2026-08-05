import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { TableNames } from "./_generated/dataModel";
import { recordAudit, requireAdmin } from "./model/auth";
import { assembleProgram } from "./model/program";

/** Content tables the panel may edit. `adminSessions` and `auditLog` are off-limits. */
export const ADMIN_TABLES = [
  "events",
  "rooms",
  "venues",
  "timeBlocks",
  "sources",
  "dataIssues",
  "corrections",
  "delegates",
  "settings",
] as const;

export type AdminTable = (typeof ADMIN_TABLES)[number];

const tableArg = v.union(
  v.literal("events"),
  v.literal("rooms"),
  v.literal("venues"),
  v.literal("timeBlocks"),
  v.literal("sources"),
  v.literal("dataIssues"),
  v.literal("corrections"),
  v.literal("delegates"),
  v.literal("settings"),
);

/** A short human label for the audit log, per table. */
function describe(table: AdminTable, doc: Record<string, unknown>): string {
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const value = doc[key];
      if (typeof value === "string" && value) return value;
      if (typeof value === "number") return String(value);
    }
    return "";
  };
  const label = pick(
    "title",
    "name",
    "name_en",
    "label",
    "key",
    "target",
    "description",
    "eventId",
    "roomId",
    "number",
  );
  return label ? `${table}: ${label.slice(0, 80)}` : table;
}

/** Documents keep a manual `order`; new rows land at the end. */
async function nextOrder(ctx: MutationCtx, table: AdminTable) {
  const rows = await ctx.db.query(table as TableNames).collect();
  return rows.reduce(
    (max, row) =>
      Math.max(max, typeof (row as { order?: number }).order === "number"
        ? (row as { order: number }).order
        : -1),
    -1,
  ) + 1;
}

/** The programme as the editor sees it: drafts included. */
export const getProgram = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    return assembleProgram(ctx, { includeDrafts: true });
  },
});

/** Creates a blank session in the given slot and returns it. */
export const createEvent = mutation({
  args: {
    token: v.string(),
    start_time: v.optional(v.string()),
    end_time: v.optional(v.string()),
  },
  returns: v.object({ id: v.string(), eventId: v.string() }),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const eventId = `session-${Date.now().toString(36)}`;
    const id = await ctx.db.insert("events", {
      eventId,
      order: await nextOrder(ctx, "events"),
      published: false,
      title: "New session",
      theme: "",
      start_time: args.start_time ?? "09:00",
      end_time: args.end_time ?? "10:00",
      venue_confirmed: false,
      speakers: [],
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, {
      action: "create",
      table: "events",
      docId: id,
      summary: "events: new session",
    });
    return { id, eventId };
  },
});

export const overview = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);

    const events = await ctx.db.query("events").collect();
    const counts: Record<string, number> = {};
    for (const table of ADMIN_TABLES) {
      counts[table] = (await ctx.db.query(table as TableNames).collect()).length;
    }

    const issues = await ctx.db.query("dataIssues").collect();
    const corrections = await ctx.db.query("corrections").collect();
    const recent = await ctx.db
      .query("auditLog")
      .withIndex("by_at")
      .order("desc")
      .take(30);

    return {
      counts,
      published: events.filter((e) => e.published).length,
      unpublished: events.filter((e) => !e.published).length,
      conflicted: events.filter((e) => e.conflicted).length,
      unconfirmedRooms: events.filter((e) => !e.venue_confirmed).length,
      openIssues: issues.filter((i) => !i.resolved).length,
      openCorrections: corrections.filter((c) => c.status === "open").length,
      speakers: events.reduce((sum, e) => sum + e.speakers.length, 0),
      unnamedSpeakers: events.reduce(
        (sum, e) => sum + e.speakers.filter((s) => !s.name).length,
        0,
      ),
      recent,
    };
  },
});

/** Full contents of one table, including unpublished rows. */
export const listTable = query({
  args: { token: v.string(), table: tableArg },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const rows = await ctx.db.query(args.table as TableNames).collect();
    return rows.sort(
      (a, b) =>
        ((a as { order?: number }).order ?? 0) -
        ((b as { order?: number }).order ?? 0),
    );
  },
});

export const getDoc = query({
  args: { token: v.string(), table: tableArg, id: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const id = ctx.db.normalizeId(args.table as TableNames, args.id);
    return id ? await ctx.db.get(id) : null;
  },
});

export const insertDoc = mutation({
  args: { token: v.string(), table: tableArg, doc: v.any() },
  returns: v.string(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const doc = { ...(args.doc as Record<string, unknown>) };
    if (doc.order === undefined) doc.order = await nextOrder(ctx, args.table);
    if (args.table === "events" || args.table === "settings") {
      doc.updatedAt = Date.now();
    }

    const id = await ctx.db.insert(args.table as TableNames, doc as never);
    await recordAudit(ctx, {
      action: "create",
      table: args.table,
      docId: id,
      summary: describe(args.table, doc),
    });
    return id;
  },
});

export const patchDoc = mutation({
  args: {
    token: v.string(),
    table: tableArg,
    id: v.string(),
    patch: v.any(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const id = ctx.db.normalizeId(args.table as TableNames, args.id);
    if (!id) throw new Error(`No such ${args.table} document: ${args.id}`);

    const patch = { ...(args.patch as Record<string, unknown>) };
    if (args.table === "events" || args.table === "settings") {
      patch.updatedAt = Date.now();
    }

    await ctx.db.patch(id, patch as never);
    const after = await ctx.db.get(id);
    await recordAudit(ctx, {
      action: "update",
      table: args.table,
      docId: args.id,
      summary: `${describe(args.table, (after ?? {}) as Record<string, unknown>)} — ${Object.keys(
        args.patch as Record<string, unknown>,
      )
        .slice(0, 6)
        .join(", ")}`,
    });
    return null;
  },
});

/**
 * Whole-document write, used by the raw JSON editor. `_id`/`_creationTime` are
 * stripped so a document can be pasted back in as it was read out.
 */
export const replaceDoc = mutation({
  args: { token: v.string(), table: tableArg, id: v.string(), doc: v.any() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const id = ctx.db.normalizeId(args.table as TableNames, args.id);
    if (!id) throw new Error(`No such ${args.table} document: ${args.id}`);

    const {
      _id: _ignoredId,
      _creationTime: _ignoredCreation,
      ...doc
    } = args.doc as Record<string, unknown>;
    if (args.table === "events" || args.table === "settings") {
      doc.updatedAt = Date.now();
    }

    await ctx.db.replace(id, doc as never);
    await recordAudit(ctx, {
      action: "replace",
      table: args.table,
      docId: args.id,
      summary: describe(args.table, doc),
    });
    return null;
  },
});

export const removeDoc = mutation({
  args: { token: v.string(), table: tableArg, id: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const id = ctx.db.normalizeId(args.table as TableNames, args.id);
    if (!id) throw new Error(`No such ${args.table} document: ${args.id}`);

    const doc = await ctx.db.get(id);
    await ctx.db.delete(id);
    await recordAudit(ctx, {
      action: "delete",
      table: args.table,
      docId: args.id,
      summary: describe(args.table, (doc ?? {}) as Record<string, unknown>),
    });
    return null;
  },
});

/** Rewrites `order` to match the given id sequence. */
export const reorderDocs = mutation({
  args: { token: v.string(), table: tableArg, ids: v.array(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    for (const [index, raw] of args.ids.entries()) {
      const id = ctx.db.normalizeId(args.table as TableNames, raw);
      if (id) await ctx.db.patch(id, { order: index } as never);
    }
    await recordAudit(ctx, {
      action: "reorder",
      table: args.table,
      summary: `${args.table}: ${args.ids.length} rows reordered`,
    });
    return null;
  },
});

/** Copies an event, so a new session can start from a similar one. */
export const duplicateEvent = mutation({
  args: { token: v.string(), id: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const id = ctx.db.normalizeId("events", args.id);
    if (!id) throw new Error(`No such event: ${args.id}`);
    const source = await ctx.db.get(id);
    if (!source) throw new Error(`No such event: ${args.id}`);

    const { _id, _creationTime, ...rest } = source;
    const copyId = await ctx.db.insert("events", {
      ...rest,
      eventId: `${rest.eventId}-copy-${Date.now().toString(36)}`,
      title: `${rest.title} (copy)`,
      published: false,
      order: await nextOrder(ctx, "events"),
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, {
      action: "duplicate",
      table: "events",
      docId: copyId,
      summary: `events: copy of ${rest.title}`,
    });
    return copyId;
  },
});

/** Upsert for the settings table, which the dashboard controls read. */
export const setSetting = mutation({
  args: {
    token: v.string(),
    key: v.string(),
    value: v.any(),
    label: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx, args.token);
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        value: args.value,
        ...(args.label ? { label: args.label } : {}),
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("settings", {
        key: args.key,
        label: args.label ?? args.key,
        value: args.value,
        updatedAt: Date.now(),
      });
    }

    await recordAudit(ctx, {
      action: existing ? "update" : "create",
      table: "settings",
      docId: existing?._id,
      summary: `settings: ${args.key}`,
    });
    return null;
  },
});
