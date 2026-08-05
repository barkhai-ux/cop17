import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/**
 * One-off data migrations. Each is written to be safe to run twice.
 *
 *   npx convex run migrations:foldMongolianAgenda
 */

type MnAgendaRow = {
  time?: string;
  duration?: string;
  title: string;
  speaker?: string;
};

const firstTime = (text?: string) => text?.match(/\d{1,2}:\d{2}/)?.[0] ?? null;
const minutesIn = (text?: string) => {
  const digits = text?.match(/\d+/)?.[0];
  return digits ? Number(digits) : null;
};

/**
 * The Mongolian running order used to live beside the English one as its own
 * list, which meant two sets of rows to keep in step. This folds each
 * Mongolian row into the English row it belongs to, so a session now has one
 * running order carrying both languages.
 *
 * Rows are matched by start time; failing that, by position when the two lists
 * are the same length. Anything left over is appended as a Mongolian-only row
 * rather than dropped.
 */
export const foldMongolianAgenda = internalMutation({
  args: {},
  returns: v.object({ events: v.number(), rows: v.number() }),
  handler: async (ctx) => {
    let touched = 0;
    let folded = 0;

    for (const event of await ctx.db.query("events").collect()) {
      const mnRows = (event.mn?.agenda ?? []) as MnAgendaRow[];
      if (mnRows.length === 0) continue;

      const agenda = [...(event.agenda ?? [])];
      const used = new Set<number>();
      const leftovers: MnAgendaRow[] = [];
      const sameShape = agenda.length === mnRows.length;

      mnRows.forEach((row, index) => {
        const time = firstTime(row.time);
        let target = time
          ? agenda.findIndex(
              (item, i) => !used.has(i) && firstTime(item.start_time ?? "") === time,
            )
          : -1;
        if (target < 0 && sameShape && !used.has(index)) target = index;

        if (target < 0) {
          leftovers.push(row);
          return;
        }

        used.add(target);
        agenda[target] = {
          ...agenda[target],
          title_mn: row.title,
          ...(row.speaker ? { speaker_mn: row.speaker } : {}),
        };
        folded += 1;
      });

      for (const row of leftovers) {
        const time = firstTime(row.time);
        agenda.push({
          order: agenda.length + 1,
          start_time: time,
          end_time: null,
          duration_minutes: minutesIn(row.duration),
          title: "",
          title_mn: row.title,
          ...(row.speaker ? { speaker_mn: row.speaker } : {}),
        });
        folded += 1;
      }

      const { agenda: _dropped, ...mn } = event.mn ?? {};
      await ctx.db.patch(event._id, {
        agenda,
        mn: Object.keys(mn).length > 0 ? mn : undefined,
        updatedAt: Date.now(),
      });
      touched += 1;
    }

    await ctx.db.insert("auditLog", {
      at: Date.now(),
      action: "migrate",
      table: "events",
      summary: `Folded ${folded} Mongolian running-order rows into ${touched} sessions`,
    });

    return { events: touched, rows: folded };
  },
});
