import type { QueryCtx } from "../_generated/server";

const bySortKey = <T extends { order: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.order - b.order);

/**
 * Everything a programme view needs, in one read. The dataset is one
 * conference day — a few dozen documents — so paging would cost more than it
 * saves, and a single query keeps every panel consistent with the others.
 *
 * `includeDrafts` is what separates the public site from the editor.
 */
export async function assembleProgram(
  ctx: QueryCtx,
  { includeDrafts }: { includeDrafts: boolean },
) {
  const [
    events,
    rooms,
    venues,
    timeBlocks,
    sources,
    dataIssues,
    corrections,
    delegates,
    settings,
  ] = await Promise.all([
    ctx.db.query("events").collect(),
    ctx.db.query("rooms").collect(),
    ctx.db.query("venues").collect(),
    ctx.db.query("timeBlocks").collect(),
    ctx.db.query("sources").collect(),
    ctx.db.query("dataIssues").collect(),
    ctx.db.query("corrections").collect(),
    ctx.db.query("delegates").collect(),
    ctx.db.query("settings").collect(),
  ]);

  return {
    events: events
      .filter((event) => includeDrafts || event.published)
      .sort(
        (a, b) =>
          a.start_time.localeCompare(b.start_time) ||
          a.end_time.localeCompare(b.end_time) ||
          a.order - b.order,
      ),
    rooms: bySortKey(rooms),
    venues: bySortKey(venues),
    timeBlocks: bySortKey(timeBlocks),
    sources: bySortKey(sources),
    dataIssues: bySortKey(dataIssues),
    corrections: bySortKey(corrections),
    delegates: bySortKey(delegates),
    settings: Object.fromEntries(settings.map((s) => [s.key, s.value])),
  };
}
