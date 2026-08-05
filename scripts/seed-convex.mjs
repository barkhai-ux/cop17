/**
 * Loads the merged programme into Convex:
 *
 *   node scripts/seed-convex.mjs
 *
 * Wipes the nine content tables and re-inserts them from `data/`. Rows go up in
 * chunks because a single shell argument tops out at 128 KB, which the events
 * table exceeds on its own.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { payload } from "./build-convex-payload.mjs";

const run = promisify(execFile);

/** Comfortably under the 128 KB single-argument limit. */
const CHUNK_BYTES = 90_000;

async function convexRun(fn, args) {
  const { stdout, stderr } = await run(
    "npx",
    ["convex", "run", fn, JSON.stringify(args)],
    { cwd: new URL("..", import.meta.url).pathname, maxBuffer: 32 * 1024 * 1024 },
  );
  if (stderr.trim() && !stderr.includes("Convex AI files")) {
    process.stderr.write(stderr);
  }
  return stdout.trim();
}

/** Splits rows so each chunk's JSON stays under the argument limit. */
function chunk(rows) {
  const chunks = [];
  let current = [];
  let size = 0;
  for (const row of rows) {
    const rowSize = JSON.stringify(row).length;
    if (current.length > 0 && size + rowSize > CHUNK_BYTES) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(row);
    size += rowSize;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

console.log("Clearing content tables…");
await convexRun("seed:reset", {});

const summary = [];
for (const [table, rows] of Object.entries(payload)) {
  const chunks = chunk(rows);
  for (const rowChunk of chunks) {
    await convexRun("seed:importRows", { table, rows: rowChunk });
  }
  summary.push(`${table}:${rows.length}`);
  console.log(
    `  ${table.padEnd(12)} ${String(rows.length).padStart(3)} rows` +
      (chunks.length > 1 ? ` (${chunks.length} chunks)` : ""),
  );
}

await convexRun("seed:finish", { summary: `Seeded ${summary.join(" ")}` });
console.log("Done.");
