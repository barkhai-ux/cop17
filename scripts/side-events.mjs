/**
 * The parallel side-event schedule ("зэрэгцээ арга хэмжээ") as Convex rows.
 *
 * `data/cop17-side-events.json` holds the document as it was written: room,
 * submission number, organizers and title, one entry per slot. This module
 * turns it into the shapes the `events`, `rooms` and `sources` tables use, so
 * both the full reseed (`build-convex-payload.mjs`) and the incremental import
 * (`import-side-events.mjs`) build the same documents.
 *
 * The schedule prints no date. It was confirmed as 25 August 2026 — the same
 * day as the rest of the programme — and the day carries no date field, so
 * nothing here records one.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export const sideEvents = JSON.parse(
  readFileSync(join(root, "data/cop17-side-events.json"), "utf8"),
);

/** The source id every side-event row points at. */
export const SIDE_EVENT_SOURCE_ID = "side_events";

export const sideEventSource = {
  sourceId: SIDE_EVENT_SOURCE_ID,
  label: sideEvents.meta.label,
  file: sideEvents.meta.source_file,
  type: "room-by-room grid",
  authority: "highest for the parallel side events",
  significance: sideEvents.meta.note,
};

/** Rooms named by the schedule; layout and capacity are not given for them. */
export function sideEventRooms() {
  return sideEvents.rooms.map((room) => ({
    roomId: room.id,
    name_en: room.name_en,
    name_mn: room.name_mn,
    layout: null,
    capacity: null,
    venueNumber: room.venue_number,
  }));
}

const blockIdFor = (start) => `block_side_${start.replace(":", "")}`;

/**
 * One block per slot of the schedule. Without them these sessions carry no
 * block and the agenda falls back to whichever programme block happens to
 * cover their start time — 08:30 would read as "Welcome".
 */
export function sideEventBlocks() {
  const slots = new Map();
  for (const event of sideEvents.events) {
    const id = blockIdFor(event.start_time);
    if (!slots.has(id)) {
      slots.set(id, {
        blockId: id,
        start: event.start_time,
        end: event.end_time,
        label: "Parallel side events",
      });
    }
  }
  return [...slots.values()];
}

/** What the schedule says about a room, carried onto the events held in it. */
const roomNote = new Map(
  sideEvents.rooms.filter((room) => room.note).map((room) => [room.id, room.note]),
);

/**
 * One event per side event. Nothing beyond the schedule is known about them —
 * no agenda, no speakers, no Mongolian wording — so those fields stay empty
 * rather than being guessed at.
 */
export function sideEventDocs(now) {
  return sideEvents.events.map((event) => ({
    eventId: `side-event-${event.submission_id}`,
    published: true,
    title: event.title,
    theme: event.theme,
    start_time: event.start_time,
    end_time: event.end_time,
    block_id: blockIdFor(event.start_time),
    venue_id: event.room_id,
    venue_confirmed: true,
    ...(roomNote.has(event.room_id)
      ? { venue_note: roomNote.get(event.room_id) }
      : {}),
    format: "Side event",
    has_concept_note: false,
    organizers: event.organizers,
    ...(event.organizers.length > 1
      ? { organizers_note: event.organizers_raw }
      : {}),
    ...(event.note ? { note: event.note } : {}),
    sources: [SIDE_EVENT_SOURCE_ID],
    speakers: [],
    updatedAt: now,
  }));
}
