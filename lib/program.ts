import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";

/* ------------------------------------------------------------------ *
 * The programme now lives in Convex. `api.public.getProgram` returns the
 * whole conference day in one subscription; everything below shapes those
 * documents into the `Session` the views render.
 * ------------------------------------------------------------------ */

export type ProgramData = FunctionReturnType<typeof api.public.getProgram>;
export type EventDoc = ProgramData["events"][number];
export type RoomDoc = ProgramData["rooms"][number];
export type VenueDoc = ProgramData["venues"][number];
export type TimeBlockDoc = ProgramData["timeBlocks"][number];
export type SourceDoc = ProgramData["sources"][number];
export type DataIssueDoc = ProgramData["dataIssues"][number];
export type CorrectionDoc = ProgramData["corrections"][number];
export type DelegateDoc = ProgramData["delegates"][number];

export type Speaker = EventDoc["speakers"][number];
export type AgendaItem = NonNullable<EventDoc["agenda"]>[number];
export type TitledPoint = NonNullable<EventDoc["key_topics"]>[number];
export type ScheduleVariant = NonNullable<EventDoc["variants"]>[number];
export type MnStrings = NonNullable<EventDoc["mn"]>;

export type Language = "en" | "mn";

/* ------------------------------------------------------------------ *
 * Settings. Each is one row of the `settings` table, editable in the
 * admin panel, so every read goes through a defaulting accessor.
 * ------------------------------------------------------------------ */

export type Meta = {
  conference: string;
  location: string;
  thematic_day: string;
  date: string;
  day_span: string;
  version?: number;
  extracted_on?: string;
  reconciliation_rule?: string;
};

export type DashboardSettings = {
  headerTitle: string;
  headerKicker: string;
  searchPlaceholder: string;
  showClock: boolean;
  showLanguageSwitch: boolean;
  defaultLanguage: Language;
  footerNote: string;
};

const META_FALLBACK: Meta = {
  conference: "UNCCD COP17",
  location: "Ulaanbaatar 2026",
  thematic_day: "Water Day",
  date: new Date().toISOString().slice(0, 10),
  day_span: "",
};

const DASHBOARD_FALLBACK: DashboardSettings = {
  headerTitle: "Water Day",
  headerKicker: "Ulaanbaatar 2026",
  searchPlaceholder: "Search sessions, speakers, organizers…",
  showClock: true,
  showLanguageSwitch: true,
  defaultLanguage: "en",
  footerNote: "United Nations Convention to Combat Desertification",
};

export function metaOf(data: ProgramData): Meta {
  return { ...META_FALLBACK, ...(data.settings.meta ?? {}) };
}

export function dashboardSettingsOf(data: ProgramData): DashboardSettings {
  return { ...DASHBOARD_FALLBACK, ...(data.settings.dashboard ?? {}) };
}

/* ------------------------------------------------------------------ *
 * Categories — derived from each event's free-text `theme`, unless the
 * event names one outright.
 * ------------------------------------------------------------------ */

export const CATEGORIES = [
  "SDS",
  "Press",
  "Negotiation",
  "Risk",
  "Finance",
  "Land",
  "Water",
  "Drought",
  "Knowledge",
  "Ceremonial",
  "Political",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_COLOR: Record<Category, string> = {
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
};

/**
 * The `sources` entry every row of the parallel side-event grid carries. They
 * are the programme's second tier: nine of them run alongside whatever the
 * main hall is doing, so the list sets them in from the sessions they run
 * beside rather than mixing them into the same column.
 */
export const SIDE_EVENT_SOURCE = "side_events";

/* ------------------------------------------------------------------ *
 * Track colours — one hue per room.
 * ------------------------------------------------------------------ */

/**
 * As many as nine side events run at once, and they all sit in the same zone,
 * so neither the theme nor the zone tells them apart — the room does. Each
 * room keeps one hue for the whole day, and the order below walks the colour
 * wheel in long strides, because the rooms a reader has to separate are the
 * ones listed next to each other. Sixteen hues covers the fifteen rooms the
 * day uses; past that the list repeats, and only rooms far apart in the list
 * ever meet again.
 */
export const TRACK_COLORS = [
  "#5cb9cc",
  "#cc945c",
  "#a683d8",
  "#81cc5c",
  "#cc5c81",
  "#ccc25c",
  "#5c8bcc",
  "#5ccc8b",
  "#cc5ccc",
  "#cc785c",
  "#5cccb9",
  "#8383d8",
  "#b0cc5c",
  "#bf7bd5",
  "#5ccc6f",
  "#cc5ca6",
] as const;

/** Sessions whose room is still unknown get no hue of their own. */
export const TRACK_FALLBACK = "#a0b9ca";

/**
 * The room order is what picks the hue, so a room keeps its colour as long as
 * the rooms before it stay put — adding an event never reshuffles the list.
 */
export function trackColorByRoom(rooms: RoomDoc[]): Map<string, string> {
  const ordered = [...rooms].sort(
    (a, b) => a.order - b.order || a.roomId.localeCompare(b.roomId),
  );
  return new Map(
    ordered.map((room, index) => [
      room.roomId,
      TRACK_COLORS[index % TRACK_COLORS.length],
    ]),
  );
}

/** First matching rule wins, so the list order is the priority order. */
const CATEGORY_RULES: [RegExp, Category][] = [
  [/sand and dust|sds/i, "SDS"],
  [/press|media/i, "Press"],
  [/negotiation/i, "Negotiation"],
  [/disaster|risk reduction/i, "Risk"],
  [/finance|investment/i, "Finance"],
  [/land restoration|land-water|land degradation/i, "Land"],
  [/wetland|water/i, "Water"],
  [/drought/i, "Drought"],
  [/knowledge|publication|report/i, "Knowledge"],
  [/ceremonial|closing/i, "Ceremonial"],
  [/political|multilateral|governance/i, "Political"],
];

export function categorize(theme: string): Category {
  for (const [pattern, category] of CATEGORY_RULES) {
    if (pattern.test(theme)) return category;
  }
  return "Other";
}

function categoryOf(event: EventDoc): Category {
  const named = event.category as Category | undefined;
  if (named && CATEGORIES.includes(named)) return named;
  return categorize(event.theme);
}

/* ------------------------------------------------------------------ *
 * Sessions — one per event, with the room, venue and block it needs
 * already resolved.
 * ------------------------------------------------------------------ */

export type Session = {
  id: string;
  title: string;
  start: string;
  end: string;
  /** Absolute instants, so status and countdowns need no extra context. */
  startAt: Date;
  endAt: Date;
  category: Category;
  color: string;
  /** The room's own hue — what separates sessions running side by side. */
  trackColor: string;
  /** True for the parallel side events, which the list indents. */
  isSideEvent: boolean;
  room: RoomDoc | null;
  roomName: string;
  roomConfirmed: boolean;
  /** Site-map marker for the room, when it is known. */
  venue: VenueDoc | null;
  blockId: string;
  blockLabel: string;
  issues: DataIssueDoc[];
  corrections: CorrectionDoc[];
  /** How much the sources agree on this slot: high, medium, low… */
  confidence: string | null;
  rationale?: string;
  variants: ScheduleVariant[];
  /** True when at least one source disagrees with the recorded slot. */
  conflicted: boolean;
  /** Only in the Mongolian grid / delegation planner, not in any English document. */
  fromOverlayOnly: boolean;
  mn?: MnStrings;
  event: EventDoc;
};

/** Combines the programme date with a "HH:MM" time in the viewer's zone. */
export function toDate(date: string, time: string) {
  return new Date(`${date}T${time}:00`);
}

function roomLabel(
  event: EventDoc,
  roomById: Map<string, RoomDoc>,
  lang: Language,
): string {
  const nameOf = (id: string) => {
    const room = roomById.get(id);
    if (!room) return id;
    return lang === "mn" ? (room.name_mn ?? room.name_en) : room.name_en;
  };
  if (event.venue_id) return nameOf(event.venue_id);
  if (event.venue_candidates?.length) {
    return `${event.venue_candidates.map(nameOf).join(" / ")} (unconfirmed)`;
  }
  return "Room to be confirmed";
}

export function buildSessions(
  data: ProgramData,
  lang: Language = "en",
): Session[] {
  const meta = metaOf(data);
  const colors: Record<string, string> = {
    ...CATEGORY_COLOR,
    ...(data.settings.categories ?? {}),
  };
  const roomById = new Map(data.rooms.map((room) => [room.roomId, room]));
  const venueByNumber = new Map(
    data.venues.map((venue) => [venue.number, venue]),
  );
  const blockById = new Map(
    data.timeBlocks.map((block) => [block.blockId, block]),
  );
  const trackColor = trackColorByRoom(data.rooms);

  /** Events created in the admin panel may not name a block. */
  const blockForTime = (start: string) =>
    data.timeBlocks.find((block) => start >= block.start && start < block.end);

  return data.events.map((event) => {
    const block =
      (event.block_id ? blockById.get(event.block_id) : undefined) ??
      blockForTime(event.start_time);
    const room = event.venue_id ? (roomById.get(event.venue_id) ?? null) : null;
    const category = categoryOf(event);

    return {
      id: event.eventId,
      title: event.title,
      start: event.start_time,
      end: event.end_time,
      startAt: toDate(meta.date, event.start_time),
      endAt: toDate(meta.date, event.end_time),
      category,
      color: colors[category] ?? CATEGORY_COLOR.Other,
      trackColor: room
        ? (trackColor.get(room.roomId) ?? TRACK_FALLBACK)
        : TRACK_FALLBACK,
      isSideEvent: event.sources?.includes(SIDE_EVENT_SOURCE) ?? false,
      room,
      roomName: roomLabel(event, roomById, lang),
      roomConfirmed: event.venue_confirmed,
      venue:
        room?.venueNumber != null
          ? (venueByNumber.get(room.venueNumber) ?? null)
          : null,
      blockId: block?.blockId ?? "block_other",
      blockLabel: block?.label ?? "Additional sessions",
      issues: data.dataIssues.filter(
        (issue) => !issue.resolved && issue.affects?.includes(event.eventId),
      ),
      corrections: data.corrections.filter((correction) =>
        correction.target.startsWith(`events[${event.eventId}]`),
      ),
      confidence: event.confidence ?? null,
      rationale: event.rationale,
      variants: event.variants ?? [],
      conflicted: event.conflicted ?? false,
      fromOverlayOnly: event.from_overlay_only ?? false,
      mn: event.mn,
      event,
    };
  });
}

/** Issues that describe the day as a whole rather than one session. */
export function dayIssues(data: ProgramData) {
  return data.dataIssues.filter(
    (issue) =>
      !issue.resolved &&
      (!issue.affects?.length || issue.affects.includes("day_overview")),
  );
}

export function sourceLabel(data: ProgramData, id: string) {
  const source = data.sources.find((s) => s.sourceId === id);
  return source?.label ?? source?.file ?? id;
}

/* ------------------------------------------------------------------ *
 * Language helpers. A missing Mongolian string falls back to English
 * and is marked as such — never machine-translated.
 * ------------------------------------------------------------------ */

export function sessionTitle(session: Session, lang: Language) {
  if (lang === "mn") {
    const mn = session.mn?.title ?? session.event.title_mn;
    if (mn) return { text: mn, translated: true };
    return { text: session.title, translated: false };
  }
  return { text: session.title, translated: true };
}

/* ------------------------------------------------------------------ *
 * Speaker helpers — the source leaves many participants unnamed.
 * ------------------------------------------------------------------ */

export function speakerName(speaker: Speaker, lang: Language = "en"): string {
  const name =
    (lang === "mn" ? (speaker.name_mn ?? speaker.name) : speaker.name) ?? null;
  if (name) {
    return speaker.honorific ? `${speaker.honorific} ${name}` : name;
  }
  return speaker.country ?? speaker.org ?? "Speaker to be confirmed";
}

export function speakerDetail(speaker: Speaker): string {
  const parts = [speaker.title, speaker.org];
  if (speaker.name && speaker.country) parts.push(speaker.country);
  return parts.filter(Boolean).join(" · ");
}

export function speakerInitials(speaker: Speaker): string {
  const source = speaker.name ?? speaker.country ?? speaker.org ?? "?";
  return source
    .split(/[\s.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** A speaker id named by a correction, e.g. `speakers[md-battsetseg]`. */
export function correctionForSpeaker(
  corrections: CorrectionDoc[],
  speakerId: string,
) {
  return corrections.find((c) => c.target.includes(`speakers[${speakerId}]`));
}
