/**
 * One-time migration: turns the two JSON extracts under `data/` plus the
 * hand-verified resolutions into the payload that seeds Convex.
 *
 * The overlay merge that `lib/program.ts` used to do at load time is baked in
 * here, so Convex holds one merged event per session while still keeping the
 * provenance (variants, confidence, sources) that made the merge auditable.
 *
 *   node scripts/build-convex-payload.mjs > payload.json   # inspect
 *   node scripts/seed-convex.mjs                          # load into Convex
 */
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import {
  sideEventBlocks,
  sideEventDocs,
  sideEventRooms,
  sideEventSource,
} from "./side-events.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

const program = readJson("data/cop17-water-day.json");
const overlay = readJson("data/cop17-water-day-overlay.json");

/* `lib/venues.ts` is plain data behind a couple of type annotations. Node 20
 * cannot import TypeScript, so strip the types and evaluate it as a module. */
async function importVenues() {
  const source = readFileSync(join(root, "lib/venues.ts"), "utf8")
    .replace(/^import type .*$/m, "")
    .replace(/^export type .*$/m, "")
    .replace(/: Venue\[\]/, "")
    .replace(/: \{ kind: FacilityKind; x: number; y: number \}\[\]/, "");
  return import(
    `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
  );
}

/* The one name decision a person has verified so far, from lib/resolutions.ts. */
const RESOLUTIONS = [
  {
    target: "events[ministerial-drought-resilience].speakers[md-battsetseg].name",
    value: "Batkhuu Battsetseg",
    note: "Mongolian form Батхүү Батцэцэг. The English Ministerial concept note's 'Batmunkh Battsetseg' is wrong.",
    resolvesIssue: "fm_name_conflict",
    verifiedOn: "2026-08-05",
  },
];
const resolutionByTarget = new Map(RESOLUTIONS.map((r) => [r.target, r]));
const resolvedIssues = new Set(
  RESOLUTIONS.map((r) => r.resolvesIssue).filter(Boolean),
);

/** Programme room ids mapped onto the numbered buildings of the site map. */
const ROOM_TO_VENUE = {
  plenary: 9,
  action_dome: 3,
  met21: 8,
  met22: 8,
  met23: 8,
  met24: 8,
};

const blockOfEvent = new Map();
for (const block of program.time_blocks) {
  for (const id of block.event_ids) blockOfEvent.set(id, block);
}
const blockForTime = (start) =>
  program.time_blocks.find((b) => start >= b.start && start < b.end);

/** Drops keys Convex has no column for, and empty values. */
function clean(object) {
  const out = {};
  for (const [key, value] of Object.entries(object)) {
    if (value === undefined) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

const firstTime = (text) => text?.match(/\d{1,2}:\d{2}/)?.[0] ?? null;
const minutesIn = (text) => {
  const digits = text?.match(/\d+/)?.[0];
  return digits ? Number(digits) : null;
};

/**
 * The overlay records the Mongolian running order as its own list. Fold each
 * row into the English row it belongs to, so a session has one running order
 * carrying both languages. Rows are matched by start time, then by position
 * when the two lists are the same length; leftovers become Mongolian-only rows.
 */
function mergeAgenda(agenda, mnRows) {
  const merged = agenda.map((item) => ({ ...item }));
  const used = new Set();
  const leftovers = [];
  const sameShape = merged.length === mnRows.length;

  mnRows.forEach((row, index) => {
    const time = firstTime(row.time);
    let target = time
      ? merged.findIndex(
          (item, i) => !used.has(i) && firstTime(item.start_time) === time,
        )
      : -1;
    if (target < 0 && sameShape && !used.has(index)) target = index;

    if (target < 0) {
      leftovers.push(row);
      return;
    }

    used.add(target);
    merged[target].title_mn = row.title;
    if (row.speaker) merged[target].speaker_mn = row.speaker;
  });

  for (const row of leftovers) {
    merged.push(
      clean({
        order: merged.length + 1,
        start_time: firstTime(row.time),
        duration_minutes: minutesIn(row.duration),
        title: "",
        title_mn: row.title,
        speaker_mn: row.speaker,
      }),
    );
  }

  return merged;
}

function buildEvent(event, fromOverlayOnly, order, now) {
  const slot = overlay.schedule[event.id];
  const recommended = slot?.recommended;
  const start_time = recommended?.start_time ?? event.start_time;
  const end_time = recommended?.end_time ?? event.end_time;
  const venue_id =
    recommended !== undefined ? recommended.venue_id : (event.venue_id ?? null);

  const block = blockOfEvent.get(event.id) ?? blockForTime(start_time);
  const variants = slot?.variants ?? [];

  const speakers = (event.speakers ?? []).map((speaker) => {
    const resolution = resolutionByTarget.get(
      `events[${event.id}].speakers[${speaker.id}].name`,
    );
    return resolution ? { ...speaker, name: resolution.value } : speaker;
  });

  const { id, start_time: _s, end_time: _e, venue_id: _v, superseded, ...rest } =
    event;

  // The Mongolian running order moves into the agenda rows themselves.
  const { agenda: mnAgendaRows, ...mnRest } = overlay.i18n_mn[id] ?? {};
  const mnStrings =
    overlay.i18n_mn[id] && Object.keys(mnRest).length > 0 ? mnRest : undefined;

  const doc = clean({
    ...rest,
    eventId: id,
    order,
    published: true,
    start_time,
    end_time,
    venue_id,
    venue_confirmed: event.venue_confirmed ?? false,
    block_id: block?.id ?? null,
    agenda: mnAgendaRows
      ? mergeAgenda(event.agenda ?? [], mnAgendaRows)
      : event.agenda,
    mn: mnStrings,
    confidence: slot?.confidence ?? null,
    rationale: slot?.rationale,
    venue_source: slot?.venue_source,
    new_detail: slot?.new_detail,
    variants,
    conflicted:
      !!recommended &&
      variants.some(
        (variant) =>
          variant.start_time !== recommended.start_time ||
          variant.end_time !== recommended.end_time ||
          variant.venue_id !== recommended.venue_id,
      ),
    from_overlay_only: fromOverlayOnly,
    updatedAt: now,
  });

  // `clean` drops empty arrays, but the schema always wants a speaker list.
  doc.speakers = speakers;
  return doc;
}

const now = Date.now();

const merged = [
  ...program.events.map((e, i) => buildEvent(e, false, i, now)),
  ...overlay.new_events.map((e, i) =>
    buildEvent(e, true, program.events.length + i, now),
  ),
  // The parallel side events stand on their own: one source, no overlay.
  ...sideEventDocs(now).map((e, i) => ({
    ...e,
    order: program.events.length + overlay.new_events.length + i,
  })),
].sort(
  (a, b) =>
    a.start_time.localeCompare(b.start_time) ||
    a.end_time.localeCompare(b.end_time),
);

/* An overlay event can replace a base one; record the link both ways. */
const byId = new Map(merged.map((e) => [e.eventId, e]));
for (const event of merged) {
  if (event.supersedes_base_event) {
    const base = byId.get(event.supersedes_base_event);
    if (base) base.superseded_by = event.eventId;
  }
}
merged.forEach((event, index) => {
  event.order = index;
});

const { MAP_VIEWBOX, CORRIDORS, VENUES, FACILITIES } = await importVenues();

export const payload = {
  events: merged,

  // The overlay's room list replaces the base one; the side-event schedule
  // adds the MET rooms only it uses.
  rooms: [
    ...overlay.rooms.map((room) => ({
      roomId: room.id,
      name_en: room.name_en,
      name_mn: room.name_mn,
      layout: room.layout ?? null,
      capacity: room.capacity ?? null,
      venueNumber: ROOM_TO_VENUE[room.id] ?? null,
    })),
    ...sideEventRooms(),
  ].map((room, order) => clean({ ...room, order })),

  venues: VENUES.map((venue, order) =>
    clean({
      number: venue.id,
      order,
      slug: venue.slug,
      name: venue.name,
      nameMn: venue.nameMn,
      mapLabel: venue.mapLabel,
      rooms: venue.rooms,
      note: venue.note,
      style: venue.style,
      color: venue.color,
      shape: venue.shape,
      capacity: venue.capacity ?? null,
    }),
  ),

  timeBlocks: [
    ...program.time_blocks.map((block) => ({
      blockId: block.id,
      start: block.start,
      end: block.end,
      label: block.label,
    })),
    ...sideEventBlocks(),
  ]
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))
    .map((block, order) => ({ ...block, order })),

  sources: [
    ...[...program.meta.sources, ...overlay.new_sources].map((source) => ({
      sourceId: source.id,
      label: source.label,
      file: source.file,
      type: source.type,
      authority: source.authority,
      significance: source.significance,
      duplicate_of: source.duplicate_of,
    })),
    sideEventSource,
  ].map((source, order) => clean({ ...source, order })),

  // The overlay's issue list replaces the base one.
  dataIssues: overlay.data_issues.map((issue, order) =>
    clean({
      issueId: issue.id,
      order,
      severity: issue.severity,
      description: issue.description,
      affects: issue.affects ?? [],
      action_required: issue.action_required,
      resolved: resolvedIssues.has(issue.id),
      resolution_note: RESOLUTIONS.find((r) => r.resolvesIssue === issue.id)
        ?.note,
      verified_on: RESOLUTIONS.find((r) => r.resolvesIssue === issue.id)
        ?.verifiedOn,
    }),
  ),

  corrections: overlay.corrections.map((correction, order) => {
    const resolution = resolutionByTarget.get(correction.target);
    return clean({
      order,
      target: correction.target,
      current_value: correction.current_value,
      alternative_value: correction.alternative_value,
      alternative_source: correction.alternative_source,
      mongolian_form: correction.mongolian_form,
      addition: correction.addition,
      source: correction.source,
      action: correction.action,
      note: correction.note,
      status: resolution ? "applied" : "open",
      applied_value: resolution?.value,
      verified_on: resolution?.verifiedOn,
    });
  }),

  delegates: overlay.mongolian_delegation_participants.people.map(
    (person, order) => clean({ order, ...person }),
  ),

  settings: [
    {
      key: "meta",
      label: "Conference meta",
      value: {
        ...program.meta,
        sources: undefined,
        overlay_version: overlay.meta.version,
        overlay_extracted_on: overlay.meta.extracted_on,
        language_note: overlay.meta.language_note,
      },
    },
    {
      key: "day_overview",
      label: "Day overview",
      value: program.day_overview,
    },
    {
      key: "day_overview_mn",
      label: "Day overview (Mongolian)",
      value: overlay.i18n_mn.day_overview ?? {},
    },
    {
      key: "rooms_note",
      label: "Rooms note",
      value: { text: overlay.rooms_note },
    },
    {
      key: "delegation_note",
      label: "Delegation note",
      value: { text: overlay.mongolian_delegation_participants.note },
    },
    {
      key: "site_map",
      label: "Site map geometry",
      value: {
        viewBox: MAP_VIEWBOX,
        corridors: CORRIDORS,
        facilities: FACILITIES,
      },
    },
    {
      key: "dashboard",
      label: "Dashboard",
      value: {
        headerTitle: program.meta.thematic_day.replace(
          "Action Agenda Thematic Day - ",
          "",
        ),
        headerKicker: program.meta.location,
        searchPlaceholder: "Search sessions, speakers, organizers…",
        showClock: true,
        showLanguageSwitch: true,
        defaultLanguage: "en",
        footerNote:
          "United Nations Convention to Combat Desertification",
      },
    },
    {
      key: "categories",
      label: "Category colours",
      value: {
        SDS: "#d97a45",
        Press: "#e0708f",
        Negotiation: "#6d8b95",
        Risk: "#b8564b",
        Finance: "#9d8ad6",
        Land: "#3d8f74",
        Water: "#3b7fb4",
        Drought: "#e9b45a",
        Knowledge: "#a8b545",
        Ceremonial: "#7fd2de",
        Political: "#4bb8c9",
        Other: "#9dc2cb",
      },
    },
  ].map((setting) => ({
    ...setting,
    value: JSON.parse(JSON.stringify(setting.value)),
    updatedAt: now,
  })),
};

/* Printing the payload is handy for inspection; `scripts/seed-convex.mjs`
 * imports it instead. */
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.stdout.write(JSON.stringify(payload));
}
