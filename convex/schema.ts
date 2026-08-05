import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Convex is the source of truth for the COP17 programme.
 *
 * The two JSON extracts under `data/` were merged once (base programme + v3
 * overlay + verified resolutions) by `scripts/build-convex-payload.mjs` and
 * imported into these tables. Field names follow the source documents so the
 * public views can read a document the same way they read the old JSON.
 */

/** Source fields are frequently "known to be unknown", so null is meaningful. */
const nullableString = v.optional(v.union(v.string(), v.null()));
const nullableNumber = v.optional(v.union(v.number(), v.null()));

const titledPoint = v.object({
  title: v.optional(v.string()),
  title_mn: v.optional(v.string()),
  heading: v.optional(v.string()),
  heading_mn: v.optional(v.string()),
  label: v.optional(v.string()),
  description: v.optional(v.string()),
  description_mn: v.optional(v.string()),
  points: v.optional(v.array(v.string())),
  points_mn: v.optional(v.array(v.string())),
});

const contact = v.object({
  organization: v.string(),
  name: v.optional(v.string()),
  email: v.optional(v.string()),
  focal_point: v.optional(v.string()),
});

const speaker = v.object({
  id: v.string(),
  honorific: nullableString,
  name: nullableString,
  org: nullableString,
  country: nullableString,
  title: nullableString,
  role: nullableString,
  name_mn: nullableString,
  status: v.string(),
  source: v.string(),
  note: v.optional(v.string()),
  confidence: v.optional(v.string()),
});

/** One row of the running order, in both languages. */
const agendaItem = v.object({
  order: v.number(),
  start_time: nullableString,
  end_time: nullableString,
  duration_minutes: nullableNumber,
  title: v.string(),
  title_mn: v.optional(v.string()),
  description: v.optional(v.string()),
  description_mn: v.optional(v.string()),
  speaker: v.optional(v.string()),
  speaker_mn: v.optional(v.string()),
  moderator_note: v.optional(v.string()),
});

/** One source's account of when and where a session happens. */
const scheduleVariant = v.object({
  source: v.string(),
  start_time: v.string(),
  end_time: v.string(),
  venue_id: nullableString,
  venue_raw: v.optional(v.string()),
  note: v.optional(v.string()),
  status: v.optional(v.string()),
});

/**
 * Verbatim Mongolian wording, one key per translatable event field. Missing
 * fields fall back to English and are marked as such — never machine
 * translated. `summary` is the counterpart of the event's `description`;
 * every other key carries the same name as the field it translates.
 */
const mnStrings = v.object({
  title: v.optional(v.string()),
  subtitle: v.optional(v.string()),
  theme: v.optional(v.string()),
  venue: v.optional(v.string()),
  format: v.optional(v.string()),
  access: v.optional(v.string()),
  aim: v.optional(v.string()),
  summary: v.optional(v.string()),
  focus: v.optional(v.string()),
  outcome: v.optional(v.string()),
  expected_outcome: v.optional(v.string()),
  audience: v.optional(v.string()),
  organizers: v.optional(v.string()),
  embedded_moment: v.optional(v.string()),
  idro_note: v.optional(v.string()),
  delegations_note: v.optional(v.string()),
  note: v.optional(v.string()),
  topics: v.optional(v.array(v.string())),
  themes: v.optional(v.array(v.string())),
  key_questions: v.optional(v.array(v.string())),
  key_moments: v.optional(v.array(v.string())),
  key_elements: v.optional(v.array(v.string())),
  key_partners: v.optional(v.array(v.string())),
  background_points: v.optional(v.array(v.string())),
  objectives: v.optional(v.array(v.string())),
  expected_outcomes: v.optional(v.array(v.string())),
  guiding_questions: v.optional(v.array(v.string())),
  focus_areas: v.optional(v.array(v.string())),
  features: v.optional(v.array(v.string())),
  idro_case_studies: v.optional(v.array(v.string())),
  access_note: v.optional(v.string()),
  agenda_warning: v.optional(v.string()),
  /** Superseded by `agenda[].title_mn`; kept so pre-merge documents still load. */
  agenda: v.optional(
    v.array(
      v.object({
        time: v.optional(v.string()),
        duration: v.optional(v.string()),
        title: v.string(),
        speaker: v.optional(v.string()),
      }),
    ),
  ),
});

const shape = v.union(
  v.object({
    kind: v.literal("rect"),
    x: v.number(),
    y: v.number(),
    w: v.number(),
    h: v.number(),
    rx: v.optional(v.number()),
  }),
  v.object({
    kind: v.literal("circle"),
    cx: v.number(),
    cy: v.number(),
    r: v.number(),
  }),
);

export const eventFields = {
  /** Stable slug from the source documents, e.g. `ministerial-drought-resilience`. */
  eventId: v.string(),
  /** Manual sort key; ties are broken by start time. */
  order: v.number(),
  /** Hidden events stay in the database but never reach the public site. */
  published: v.boolean(),

  title: v.string(),
  title_mn: v.optional(v.string()),
  subtitle: v.optional(v.string()),
  theme: v.string(),
  /** Overrides the theme-derived category when set. */
  category: v.optional(v.string()),

  start_time: v.string(),
  end_time: v.string(),
  block_id: nullableString,

  venue_id: nullableString,
  venue_candidates: v.optional(v.array(v.string())),
  venue_confirmed: v.boolean(),
  venue_note: v.optional(v.string()),

  status: v.optional(v.string()),
  format: v.optional(v.string()),
  access: v.optional(v.string()),
  audience: v.optional(v.string()),
  reliability: v.optional(v.string()),
  time_confirmed: v.optional(v.boolean()),
  confirmed: v.optional(v.boolean()),
  single_source: v.optional(v.boolean()),
  has_concept_note: v.optional(v.boolean()),
  concept_note_status: v.optional(v.string()),
  draft_date: v.optional(v.string()),
  is_water_day_programming: v.optional(v.boolean()),

  aim: v.optional(v.string()),
  description: v.optional(v.string()),
  focus: v.optional(v.string()),
  outcome: v.optional(v.string()),
  note: v.optional(v.string()),
  idro_note: v.optional(v.string()),
  agenda_note: v.optional(v.string()),
  delegations_note: v.optional(v.string()),
  organizers_note: v.optional(v.string()),
  embedded_moment: v.optional(v.string()),
  co_chair_note: v.optional(v.string()),

  organizers: v.optional(v.array(v.string())),
  key_partners: v.optional(v.array(v.string())),
  sources: v.optional(v.array(v.string())),

  background_points: v.optional(v.array(v.string())),
  objectives: v.optional(v.array(v.string())),
  expected_outcomes: v.optional(v.array(v.string())),
  guiding_questions: v.optional(v.array(v.string())),
  key_questions: v.optional(v.array(v.string())),
  key_elements: v.optional(v.array(v.string())),
  key_moments: v.optional(v.array(v.string())),
  features: v.optional(v.array(v.string())),
  focus_areas: v.optional(v.array(v.string())),
  topics: v.optional(v.array(v.string())),
  idro_case_studies: v.optional(v.array(v.string())),

  key_topics: v.optional(v.array(titledPoint)),
  gisds_elements: v.optional(v.array(titledPoint)),
  background_sections: v.optional(v.array(titledPoint)),
  key_statistics: v.optional(
    v.array(v.object({ value: v.string(), label: v.string() })),
  ),
  co_chairs: v.optional(
    v.array(
      v.object({
        role: v.optional(v.string()),
        name: nullableString,
        country: nullableString,
        title: nullableString,
        status: v.optional(v.string()),
      }),
    ),
  ),

  lead: v.optional(
    v.object({
      organization: v.string(),
      focal_point: v.optional(v.string()),
    }),
  ),
  supporting: v.optional(v.array(contact)),
  contacts: v.optional(v.array(contact)),

  agenda: v.optional(v.array(agendaItem)),
  speakers: v.array(speaker),
  mn: v.optional(mnStrings),

  /* Provenance carried over from the overlay merge. */
  confidence: nullableString,
  rationale: v.optional(v.string()),
  /** Which source settled the room, and what the overlay added. */
  venue_source: v.optional(v.string()),
  new_detail: v.optional(v.string()),
  variants: v.optional(v.array(scheduleVariant)),
  /** True when a source disagrees with the slot recorded above. */
  conflicted: v.optional(v.boolean()),
  /** Only in the Mongolian grid / delegation planner, not in any EN document. */
  from_overlay_only: v.optional(v.boolean()),
  supersedes_base_event: v.optional(v.string()),
  superseded_by: v.optional(v.string()),

  updatedAt: v.number(),
};

export const roomFields = {
  roomId: v.string(),
  order: v.number(),
  name_en: v.string(),
  name_mn: v.optional(v.string()),
  layout: nullableString,
  capacity: nullableNumber,
  /** Site-map marker this room sits in, 1–15. */
  venueNumber: nullableNumber,
};

export const venueFields = {
  /** Marker number on the printed map. */
  number: v.number(),
  order: v.number(),
  slug: v.string(),
  name: v.string(),
  nameMn: v.string(),
  mapLabel: v.optional(v.string()),
  rooms: v.optional(v.string()),
  note: v.optional(v.string()),
  style: v.union(v.literal("zone"), v.literal("white"), v.literal("amber")),
  color: v.string(),
  shape,
  capacity: nullableNumber,
};

export const timeBlockFields = {
  blockId: v.string(),
  order: v.number(),
  start: v.string(),
  end: v.string(),
  label: v.string(),
};

export const sourceFields = {
  sourceId: v.string(),
  order: v.number(),
  label: v.optional(v.string()),
  file: v.optional(v.string()),
  type: v.string(),
  authority: v.optional(v.string()),
  significance: v.optional(v.string()),
  duplicate_of: v.optional(v.string()),
};

export const dataIssueFields = {
  issueId: v.string(),
  order: v.number(),
  severity: v.string(),
  description: v.string(),
  affects: v.optional(v.array(v.string())),
  action_required: v.optional(v.string()),
  /** Set once a person has verified the answer. */
  resolved: v.boolean(),
  resolution_note: v.optional(v.string()),
  verified_on: v.optional(v.string()),
};

export const correctionFields = {
  order: v.number(),
  /** Dotted path into the source data, e.g. `events[x].speakers[y].name`. */
  target: v.string(),
  current_value: v.optional(v.string()),
  alternative_value: v.optional(v.string()),
  alternative_source: v.optional(v.string()),
  mongolian_form: v.optional(v.string()),
  addition: v.optional(v.string()),
  source: v.optional(v.string()),
  action: v.optional(v.string()),
  note: v.optional(v.string()),
  status: v.union(v.literal("open"), v.literal("applied")),
  /** The value a person decided on, when the correction has been applied. */
  applied_value: v.optional(v.string()),
  verified_on: v.optional(v.string()),
};

export const delegateFields = {
  order: v.number(),
  name_mn: v.string(),
  name_en: v.string(),
  title_mn: v.optional(v.string()),
  title_en: v.optional(v.string()),
  status: v.optional(v.string()),
  recorded_role: v.optional(v.string()),
};

export default defineSchema({
  events: defineTable(eventFields).index("by_eventId", ["eventId"]),

  rooms: defineTable(roomFields).index("by_roomId", ["roomId"]),

  venues: defineTable(venueFields).index("by_number", ["number"]),

  timeBlocks: defineTable(timeBlockFields).index("by_blockId", ["blockId"]),

  sources: defineTable(sourceFields).index("by_sourceId", ["sourceId"]),

  dataIssues: defineTable(dataIssueFields).index("by_issueId", ["issueId"]),

  corrections: defineTable(correctionFields),

  delegates: defineTable(delegateFields),

  /**
   * Free-form site configuration: conference meta, day overview, dashboard
   * copy and feature toggles. One document per key, value shape is per key,
   * so the admin panel edits it as JSON.
   */
  settings: defineTable({
    key: v.string(),
    label: v.string(),
    value: v.any(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  /** Admin sign-ins. The password itself lives in a Convex env var. */
  adminSessions: defineTable({
    token: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
    label: v.optional(v.string()),
  }).index("by_token", ["token"]),

  /** Every write made through the admin panel. */
  auditLog: defineTable({
    at: v.number(),
    action: v.string(),
    table: v.string(),
    docId: v.optional(v.string()),
    summary: v.string(),
  }).index("by_at", ["at"]),
});
