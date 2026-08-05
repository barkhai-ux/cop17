import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { TableNames } from "./_generated/dataModel";

/** Tables the migration owns. Anything else (sessions, audit log) is left alone. */
const CONTENT_TABLES = [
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

async function clearTable(ctx: MutationCtx, table: TableNames) {
  for (const doc of await ctx.db.query(table).collect()) {
    await ctx.db.delete(doc._id);
  }
}

/**
 * Import runs in three steps — `reset`, then `importRows` per chunk, then
 * `finish` — because a shell argument caps out at 128 KB and the merged
 * programme is larger than that. `scripts/seed-convex.mjs` drives them.
 */
export const reset = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    for (const table of CONTENT_TABLES) await clearTable(ctx, table);
    return null;
  },
});

export const importRows = internalMutation({
  args: { table: tableArg, rows: v.array(v.any()) },
  returns: v.number(),
  handler: async (ctx, args) => {
    for (const row of args.rows) {
      await ctx.db.insert(args.table as TableNames, row as never);
    }
    return args.rows.length;
  },
});

/**
 * Adds rows to a table without touching anything already there, matching on
 * `keyField` so a re-run updates rather than duplicates. This is how a new
 * source document is loaded into a deployment that has been edited since the
 * last full import — `reset` would throw those edits away.
 *
 * An existing row keeps its `order`; new rows land at the end.
 */
export const upsertRows = internalMutation({
  args: { table: tableArg, keyField: v.string(), rows: v.array(v.any()) },
  returns: v.object({ inserted: v.number(), updated: v.number() }),
  handler: async (ctx, args) => {
    const existing = await ctx.db.query(args.table as TableNames).collect();
    const byKey = new Map(
      existing.map((doc) => [
        (doc as Record<string, unknown>)[args.keyField],
        doc,
      ]),
    );
    let nextOrder =
      existing.reduce(
        (max, doc) => Math.max(max, (doc as { order?: number }).order ?? -1),
        -1,
      ) + 1;

    let inserted = 0;
    let updated = 0;
    for (const row of args.rows as Record<string, unknown>[]) {
      const match = byKey.get(row[args.keyField]);
      if (match) {
        const { order: _ignored, ...patch } = row;
        await ctx.db.patch(match._id, patch as never);
        updated += 1;
      } else {
        await ctx.db.insert(args.table as TableNames, {
          ...row,
          order: nextOrder++,
        } as never);
        inserted += 1;
      }
    }

    await ctx.db.insert("auditLog", {
      at: Date.now(),
      action: "import",
      table: args.table,
      summary: `${args.table}: ${inserted} inserted, ${updated} updated`,
    });

    return { inserted, updated };
  },
});

/** Removes named rows — the counterpart of `upsertRows`, matched the same way. */
export const deleteRows = internalMutation({
  args: { table: tableArg, keyField: v.string(), keys: v.array(v.string()) },
  returns: v.number(),
  handler: async (ctx, args) => {
    const wanted = new Set(args.keys);
    let deleted = 0;
    for (const doc of await ctx.db.query(args.table as TableNames).collect()) {
      const key = (doc as Record<string, unknown>)[args.keyField];
      if (typeof key !== "string" || !wanted.has(key)) continue;
      await ctx.db.delete(doc._id);
      deleted += 1;
    }

    await ctx.db.insert("auditLog", {
      at: Date.now(),
      action: "delete",
      table: args.table,
      summary: `${args.table}: ${deleted} rows deleted (${args.keys.join(", ")})`,
    });

    return deleted;
  },
});

export const finish = internalMutation({
  args: { summary: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("auditLog", {
      at: Date.now(),
      action: "import",
      table: "*",
      summary: args.summary,
    });
    return null;
  },
});
