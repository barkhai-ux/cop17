import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Seven days: long enough for a working week of edits, short enough to expire. */
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export class AdminAuthError extends Error {
  constructor(message = "Not signed in as an administrator") {
    super(message);
    this.name = "AdminAuthError";
  }
}

/** Length-independent comparison, so a wrong password leaks no timing signal. */
export function passwordMatches(candidate: string, expected: string) {
  const a = new TextEncoder().encode(candidate);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

export async function sessionForToken(ctx: QueryCtx, token: string) {
  if (!token) return null;
  const session = await ctx.db
    .query("adminSessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (!session) return null;
  if (session.expiresAt < Date.now()) return null;
  return session;
}

/** Throws unless the caller holds a live admin session. */
export async function requireAdmin(ctx: QueryCtx, token: string) {
  const session = await sessionForToken(ctx, token);
  if (!session) throw new AdminAuthError();
  return session;
}

export async function recordAudit(
  ctx: MutationCtx,
  entry: { action: string; table: string; docId?: string; summary: string },
) {
  await ctx.db.insert("auditLog", { at: Date.now(), ...entry });
}
