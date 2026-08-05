/**
 * Loads the parallel side-event schedule into a running deployment:
 *
 *   node scripts/import-side-events.mjs
 *
 * Unlike `seed-convex.mjs` this adds only what the schedule describes — its
 * MET rooms, its time blocks, its source entry and its 35 sessions — and leaves every other row
 * alone, so edits made in the admin panel survive. Rows are matched by
 * `roomId` / `blockId` / `sourceId` / `eventId`, so running it twice is harmless.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  sideEventBlocks,
  sideEventDocs,
  sideEventRooms,
  sideEventSource,
} from "./side-events.mjs";

const run = promisify(execFile);

async function upsert(table, keyField, rows) {
  const { stdout, stderr } = await run(
    "npx",
    [
      "convex",
      "run",
      "seed:upsertRows",
      JSON.stringify({ table, keyField, rows }),
    ],
    { cwd: new URL("..", import.meta.url).pathname, maxBuffer: 32 * 1024 * 1024 },
  );
  if (stderr.trim() && !stderr.includes("Convex AI files")) {
    process.stderr.write(stderr);
  }
  console.log(`  ${table.padEnd(8)} ${stdout.trim()}`);
}

const now = Date.now();

await upsert("rooms", "roomId", sideEventRooms());
await upsert("timeBlocks", "blockId", sideEventBlocks());
await upsert("sources", "sourceId", [sideEventSource]);
await upsert("events", "eventId", sideEventDocs(now));

console.log("Done.");
