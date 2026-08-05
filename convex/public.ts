import { v } from "convex/values";
import { query } from "./_generated/server";
import { assembleProgram } from "./model/program";

/** The published programme, as the public dashboard renders it. */
export const getProgram = query({
  args: {},
  handler: async (ctx) => assembleProgram(ctx, { includeDrafts: false }),
});

/** Used by the per-session page for metadata and the 404 check. */
export const getEvent = query({
  args: { eventId: v.string() },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("events")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .unique();
    return event && event.published ? event : null;
  },
});
