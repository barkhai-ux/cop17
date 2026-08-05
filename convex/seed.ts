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
