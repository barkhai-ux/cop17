import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  SESSION_MS,
  passwordMatches,
  recordAudit,
  sessionForToken,
} from "./model/auth";

/**
 * Admin sign-in. The password lives in the Convex environment
 * (`npx convex env set ADMIN_PASSWORD …`), never in the client bundle.
 */
export const signIn = mutation({
  args: { password: v.string(), label: v.optional(v.string()) },
  returns: v.object({
    token: v.union(v.string(), v.null()),
    expiresAt: v.union(v.number(), v.null()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const expected = process.env.ADMIN_PASSWORD;
    if (!expected) {
      return {
        token: null,
        expiresAt: null,
        error:
          "ADMIN_PASSWORD is not set on this deployment. Run: npx convex env set ADMIN_PASSWORD <password>",
      };
    }
    if (!passwordMatches(args.password, expected)) {
      return { token: null, expiresAt: null, error: "Wrong password" };
    }

    const now = Date.now();
    const token = crypto.randomUUID();
    await ctx.db.insert("adminSessions", {
      token,
      createdAt: now,
      expiresAt: now + SESSION_MS,
      label: args.label,
    });
    await recordAudit(ctx, {
      action: "sign-in",
      table: "adminSessions",
      summary: args.label ? `Signed in (${args.label})` : "Signed in",
    });

    // Housekeeping: drop sessions that have already lapsed.
    for (const session of await ctx.db.query("adminSessions").collect()) {
      if (session.expiresAt < now) await ctx.db.delete(session._id);
    }

    return { token, expiresAt: now + SESSION_MS, error: undefined };
  },
});

export const signOut = mutation({
  args: { token: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const session = await sessionForToken(ctx, args.token);
    if (session) await ctx.db.delete(session._id);
    return null;
  },
});

/** Cheap check the admin shell runs on load to decide login vs. dashboard. */
export const isSignedIn = query({
  args: { token: v.string() },
  returns: v.boolean(),
  handler: async (ctx, args) => (await sessionForToken(ctx, args.token)) !== null,
});
