import { CATEGORIES } from "@/lib/program";

/**
 * Field specifications drive the whole admin panel: the list columns, the
 * editor form and the per-table "new row" defaults. Anything a document holds
 * that is not specified here is still editable through the JSON tab, so the
 * panel never blocks a write the schema would accept.
 */

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "color"
  | "stringList"
  | "objectList"
  | "json";

export type FieldSpec = {
  name: string;
  label: string;
  type: FieldType;
  group?: string;
  help?: string;
  /** Static choices for a `select`. */
  options?: string[];
  /** Choices pulled from another table at render time. */
  optionsFrom?: "rooms" | "timeBlocks" | "sources" | "events" | "venues";
  /** Sub-fields for an `objectList`. */
  item?: FieldSpec[];
  /** Full-width fields get their own row in the two-column grid. */
  wide?: boolean;
};

export const ADMIN_TABLES = [
  "events",
  "rooms",
  "venues",
  "timeBlocks",
  "sources",
  "dataIssues",
  "corrections",
  "delegates",
  "settings",
] as const;

export type AdminTable = (typeof ADMIN_TABLES)[number];

const titledPointItem: FieldSpec[] = [
  { name: "title", label: "Title", type: "text" },
  { name: "heading", label: "Heading", type: "text" },
  { name: "label", label: "Label", type: "text" },
  { name: "description", label: "Description", type: "textarea", wide: true },
  { name: "points", label: "Points", type: "stringList", wide: true },
];

const contactItem: FieldSpec[] = [
  { name: "organization", label: "Organization", type: "text" },
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Email", type: "text" },
  { name: "focal_point", label: "Focal point", type: "text" },
];

const eventFields: FieldSpec[] = [
  // Basics
  {
    name: "title",
    label: "Title",
    type: "text",
    group: "Basics",
    wide: true,
  },
  { name: "title_mn", label: "Title (Mongolian)", type: "text", group: "Basics", wide: true },
  { name: "subtitle", label: "Subtitle", type: "text", group: "Basics", wide: true },
  {
    name: "eventId",
    label: "Slug",
    type: "text",
    group: "Basics",
    help: "Used in the /session/… URL. Changing it breaks existing links.",
  },
  { name: "theme", label: "Theme", type: "text", group: "Basics" },
  {
    name: "category",
    label: "Category",
    type: "select",
    group: "Basics",
    options: [...CATEGORIES],
    help: "Leave empty to derive the category from the theme.",
  },
  { name: "published", label: "Published", type: "boolean", group: "Basics" },
  { name: "order", label: "Sort order", type: "number", group: "Basics" },

  // Schedule
  { name: "start_time", label: "Start (HH:MM)", type: "text", group: "Schedule" },
  { name: "end_time", label: "End (HH:MM)", type: "text", group: "Schedule" },
  {
    name: "block_id",
    label: "Time block",
    type: "select",
    group: "Schedule",
    optionsFrom: "timeBlocks",
  },
  {
    name: "time_confirmed",
    label: "Time confirmed",
    type: "boolean",
    group: "Schedule",
  },

  // Room
  {
    name: "venue_id",
    label: "Room",
    type: "select",
    group: "Room",
    optionsFrom: "rooms",
  },
  {
    name: "venue_confirmed",
    label: "Room confirmed",
    type: "boolean",
    group: "Room",
  },
  {
    name: "venue_candidates",
    label: "Candidate rooms",
    type: "stringList",
    group: "Room",
    wide: true,
  },
  { name: "venue_note", label: "Room note", type: "textarea", group: "Room", wide: true },

  // Status
  { name: "status", label: "Status", type: "text", group: "Status" },
  { name: "format", label: "Format", type: "text", group: "Status" },
  { name: "access", label: "Access", type: "text", group: "Status" },
  { name: "audience", label: "Audience", type: "text", group: "Status" },
  { name: "reliability", label: "Reliability", type: "text", group: "Status" },
  { name: "confirmed", label: "Confirmed", type: "boolean", group: "Status" },
  { name: "single_source", label: "Single source", type: "boolean", group: "Status" },
  {
    name: "has_concept_note",
    label: "Has concept note",
    type: "boolean",
    group: "Status",
  },
  {
    name: "concept_note_status",
    label: "Concept note status",
    type: "text",
    group: "Status",
  },
  { name: "draft_date", label: "Draft date", type: "text", group: "Status" },
  {
    name: "is_water_day_programming",
    label: "Water Day programming",
    type: "boolean",
    group: "Status",
  },

  // Narrative
  { name: "aim", label: "Aim", type: "textarea", group: "Narrative", wide: true },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    group: "Narrative",
    wide: true,
  },
  { name: "focus", label: "Focus", type: "textarea", group: "Narrative", wide: true },
  { name: "outcome", label: "Outcome", type: "textarea", group: "Narrative", wide: true },
  { name: "note", label: "Note", type: "textarea", group: "Narrative", wide: true },
  {
    name: "embedded_moment",
    label: "Embedded moment",
    type: "textarea",
    group: "Narrative",
    wide: true,
  },
  { name: "idro_note", label: "IDRO note", type: "textarea", group: "Narrative", wide: true },
  {
    name: "agenda_note",
    label: "Agenda note",
    type: "textarea",
    group: "Narrative",
    wide: true,
  },
  {
    name: "delegations_note",
    label: "Delegations note",
    type: "textarea",
    group: "Narrative",
    wide: true,
  },

  // Lists
  { name: "organizers", label: "Organizers", type: "stringList", group: "Lists", wide: true },
  {
    name: "organizers_note",
    label: "Organizers note",
    type: "textarea",
    group: "Lists",
    wide: true,
  },
  { name: "key_partners", label: "Key partners", type: "stringList", group: "Lists", wide: true },
  { name: "background_points", label: "Background points", type: "stringList", group: "Lists", wide: true },
  { name: "objectives", label: "Objectives", type: "stringList", group: "Lists", wide: true },
  { name: "expected_outcomes", label: "Expected outcomes", type: "stringList", group: "Lists", wide: true },
  { name: "guiding_questions", label: "Guiding questions", type: "stringList", group: "Lists", wide: true },
  { name: "key_questions", label: "Key questions", type: "stringList", group: "Lists", wide: true },
  { name: "key_elements", label: "Key elements", type: "stringList", group: "Lists", wide: true },
  { name: "key_moments", label: "Key moments", type: "stringList", group: "Lists", wide: true },
  { name: "features", label: "Features", type: "stringList", group: "Lists", wide: true },
  { name: "focus_areas", label: "Focus areas", type: "stringList", group: "Lists", wide: true },
  { name: "topics", label: "Topics", type: "stringList", group: "Lists", wide: true },
  { name: "idro_case_studies", label: "IDRO case studies", type: "stringList", group: "Lists", wide: true },

  // People
  {
    name: "speakers",
    label: "Speakers",
    type: "objectList",
    group: "People",
    wide: true,
    item: [
      { name: "id", label: "Id", type: "text" },
      { name: "honorific", label: "Honorific", type: "text" },
      { name: "name", label: "Name", type: "text" },
      { name: "name_mn", label: "Name (Mongolian)", type: "text" },
      { name: "org", label: "Organization", type: "text" },
      { name: "country", label: "Country", type: "text" },
      { name: "title", label: "Title", type: "text" },
      { name: "role", label: "Role", type: "text" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: ["listed", "tbc", "unnamed"],
      },
      { name: "source", label: "Source", type: "text" },
      { name: "note", label: "Note", type: "textarea", wide: true },
      { name: "confidence", label: "Confidence", type: "text" },
    ],
  },
  {
    name: "co_chairs",
    label: "Co-chairs",
    type: "objectList",
    group: "People",
    wide: true,
    item: [
      { name: "role", label: "Role", type: "text" },
      { name: "name", label: "Name", type: "text" },
      { name: "country", label: "Country", type: "text" },
      { name: "title", label: "Title", type: "text" },
      { name: "status", label: "Status", type: "text" },
    ],
  },
  {
    name: "co_chair_note",
    label: "Co-chair note",
    type: "textarea",
    group: "People",
    wide: true,
  },
  {
    name: "lead",
    label: "Lead organization",
    type: "json",
    group: "People",
    wide: true,
    help: '{ "organization": "…", "focal_point": "…" }',
  },
  {
    name: "supporting",
    label: "Supporting",
    type: "objectList",
    group: "People",
    wide: true,
    item: contactItem,
  },
  {
    name: "contacts",
    label: "Contacts",
    type: "objectList",
    group: "People",
    wide: true,
    item: contactItem,
  },

  // Running order
  {
    name: "agenda",
    label: "Running order",
    type: "objectList",
    group: "Running order",
    wide: true,
    item: [
      { name: "order", label: "#", type: "number" },
      { name: "start_time", label: "Start", type: "text" },
      { name: "end_time", label: "End", type: "text" },
      { name: "duration_minutes", label: "Minutes", type: "number" },
      { name: "title", label: "Title", type: "text", wide: true },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "moderator_note", label: "Moderator note", type: "textarea", wide: true },
    ],
  },

  // Structured content
  {
    name: "key_topics",
    label: "Key topics",
    type: "objectList",
    group: "Structured content",
    wide: true,
    item: titledPointItem,
  },
  {
    name: "gisds_elements",
    label: "GISDS elements",
    type: "objectList",
    group: "Structured content",
    wide: true,
    item: titledPointItem,
  },
  {
    name: "background_sections",
    label: "Background sections",
    type: "objectList",
    group: "Structured content",
    wide: true,
    item: titledPointItem,
  },
  {
    name: "key_statistics",
    label: "Key figures",
    type: "objectList",
    group: "Structured content",
    wide: true,
    item: [
      { name: "value", label: "Value", type: "text" },
      { name: "label", label: "Label", type: "text" },
    ],
  },

  // Mongolian
  {
    name: "mn",
    label: "Mongolian strings",
    type: "json",
    group: "Mongolian",
    wide: true,
    help: "Verbatim wording from the Mongolian documents. Missing keys fall back to English.",
  },

  // Provenance
  { name: "sources", label: "Sources", type: "stringList", group: "Provenance", wide: true },
  {
    name: "confidence",
    label: "Confidence",
    type: "select",
    group: "Provenance",
    options: ["high", "medium", "low"],
  },
  { name: "conflicted", label: "Sources conflict", type: "boolean", group: "Provenance" },
  {
    name: "from_overlay_only",
    label: "Mongolian sources only",
    type: "boolean",
    group: "Provenance",
  },
  { name: "venue_source", label: "Room source", type: "text", group: "Provenance" },
  { name: "rationale", label: "Rationale", type: "textarea", group: "Provenance", wide: true },
  { name: "new_detail", label: "New detail", type: "textarea", group: "Provenance", wide: true },
  {
    name: "supersedes_base_event",
    label: "Supersedes event",
    type: "select",
    group: "Provenance",
    optionsFrom: "events",
  },
  {
    name: "superseded_by",
    label: "Superseded by",
    type: "select",
    group: "Provenance",
    optionsFrom: "events",
  },
  {
    name: "variants",
    label: "Schedule variants",
    type: "objectList",
    group: "Provenance",
    wide: true,
    item: [
      { name: "source", label: "Source", type: "text" },
      { name: "start_time", label: "Start", type: "text" },
      { name: "end_time", label: "End", type: "text" },
      { name: "venue_id", label: "Room", type: "select", optionsFrom: "rooms" },
      { name: "venue_raw", label: "Room as written", type: "text" },
      { name: "status", label: "Status", type: "text" },
      { name: "note", label: "Note", type: "textarea", wide: true },
    ],
  },
];

export type TableSpec = {
  label: string;
  singular: string;
  description: string;
  /** Column shown first in the list. */
  titleField: string;
  subtitleFields: string[];
  fields: FieldSpec[];
  /** Values pre-filled when creating a row. */
  defaults: Record<string, unknown>;
};

export const TABLE_SPECS: Record<AdminTable, TableSpec> = {
  events: {
    label: "Sessions",
    singular: "session",
    description:
      "Every session on the programme. Unpublished sessions stay in the database but never reach the public site.",
    titleField: "title",
    subtitleFields: ["start_time", "end_time", "theme"],
    fields: eventFields,
    defaults: {
      eventId: "new-session",
      title: "New session",
      theme: "",
      start_time: "09:00",
      end_time: "10:00",
      venue_confirmed: false,
      published: false,
      speakers: [],
    },
  },

  rooms: {
    label: "Rooms",
    singular: "room",
    description: "Rooms sessions are assigned to, with layout and capacity.",
    titleField: "name_en",
    subtitleFields: ["roomId", "capacity"],
    fields: [
      { name: "roomId", label: "Id", type: "text" },
      { name: "order", label: "Sort order", type: "number" },
      { name: "name_en", label: "Name (English)", type: "text", wide: true },
      { name: "name_mn", label: "Name (Mongolian)", type: "text", wide: true },
      { name: "layout", label: "Layout", type: "text" },
      { name: "capacity", label: "Capacity", type: "number" },
      {
        name: "venueNumber",
        label: "Site-map marker",
        type: "number",
        help: "Marker number of the building this room sits in, 1–15.",
      },
    ],
    defaults: { roomId: "new_room", name_en: "New room" },
  },

  venues: {
    label: "Site map",
    singular: "venue",
    description:
      "Buildings and zones drawn on the site map, in the map's own 470 × 1260 viewBox.",
    titleField: "name",
    subtitleFields: ["number", "slug"],
    fields: [
      { name: "number", label: "Marker number", type: "number" },
      { name: "order", label: "Sort order", type: "number" },
      { name: "slug", label: "Slug", type: "text" },
      { name: "name", label: "Name", type: "text", wide: true },
      { name: "nameMn", label: "Name (Mongolian)", type: "text", wide: true },
      { name: "mapLabel", label: "Label on the map", type: "text" },
      { name: "rooms", label: "Rooms served", type: "text" },
      { name: "note", label: "Note", type: "textarea", wide: true },
      {
        name: "style",
        label: "Style",
        type: "select",
        options: ["zone", "white", "amber"],
      },
      { name: "color", label: "Colour", type: "color" },
      { name: "capacity", label: "Capacity", type: "number" },
      {
        name: "shape",
        label: "Shape",
        type: "json",
        wide: true,
        help: 'Rect: { "kind": "rect", "x": 0, "y": 0, "w": 10, "h": 10, "rx": 8 } — Circle: { "kind": "circle", "cx": 0, "cy": 0, "r": 10 }',
      },
    ],
    defaults: {
      number: 0,
      slug: "new-venue",
      name: "New venue",
      nameMn: "",
      style: "white",
      color: "#ffffff",
      shape: { kind: "rect", x: 0, y: 0, w: 100, h: 60, rx: 8 },
    },
  },

  timeBlocks: {
    label: "Time blocks",
    singular: "time block",
    description: "The bands the programme list groups sessions into.",
    titleField: "label",
    subtitleFields: ["start", "end"],
    fields: [
      { name: "blockId", label: "Id", type: "text" },
      { name: "order", label: "Sort order", type: "number" },
      { name: "label", label: "Label", type: "text", wide: true },
      { name: "start", label: "Start (HH:MM)", type: "text" },
      { name: "end", label: "End (HH:MM)", type: "text" },
    ],
    defaults: { blockId: "block_new", label: "New block", start: "09:00", end: "10:00" },
  },

  sources: {
    label: "Sources",
    singular: "source",
    description: "The documents the programme was extracted from.",
    titleField: "label",
    subtitleFields: ["sourceId", "type"],
    fields: [
      { name: "sourceId", label: "Id", type: "text" },
      { name: "order", label: "Sort order", type: "number" },
      { name: "label", label: "Label", type: "text", wide: true },
      { name: "file", label: "File", type: "text", wide: true },
      { name: "type", label: "Type", type: "text" },
      { name: "authority", label: "Authority", type: "text" },
      { name: "significance", label: "Significance", type: "textarea", wide: true },
      { name: "duplicate_of", label: "Duplicate of", type: "text" },
    ],
    defaults: { sourceId: "new_source", type: "document" },
  },

  dataIssues: {
    label: "Data issues",
    singular: "data issue",
    description:
      "Known gaps and contradictions in the source documents. Resolved issues stop appearing on the public site.",
    titleField: "description",
    subtitleFields: ["issueId", "severity"],
    fields: [
      { name: "issueId", label: "Id", type: "text" },
      { name: "order", label: "Sort order", type: "number" },
      {
        name: "severity",
        label: "Severity",
        type: "select",
        options: ["high", "medium", "low"],
      },
      { name: "resolved", label: "Resolved", type: "boolean" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "action_required", label: "Action required", type: "textarea", wide: true },
      {
        name: "affects",
        label: "Affected sessions",
        type: "stringList",
        wide: true,
        help: "Session slugs, or `day_overview` for the day as a whole.",
      },
      { name: "resolution_note", label: "Resolution note", type: "textarea", wide: true },
      { name: "verified_on", label: "Verified on", type: "text" },
    ],
    defaults: { issueId: "new_issue", severity: "medium", resolved: false, description: "" },
  },

  corrections: {
    label: "Corrections",
    singular: "correction",
    description:
      "Open questions on specific values, and the decisions people have made about them.",
    titleField: "target",
    subtitleFields: ["status", "action"],
    fields: [
      { name: "order", label: "Sort order", type: "number" },
      {
        name: "target",
        label: "Target",
        type: "text",
        wide: true,
        help: "Dotted path, e.g. events[opening-segment].speakers[op-france].name",
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: ["open", "applied"],
      },
      { name: "current_value", label: "Current value", type: "text", wide: true },
      { name: "alternative_value", label: "Alternative value", type: "text", wide: true },
      { name: "alternative_source", label: "Alternative source", type: "text" },
      { name: "mongolian_form", label: "Mongolian form", type: "text" },
      { name: "addition", label: "Addition", type: "textarea", wide: true },
      { name: "source", label: "Source", type: "text" },
      { name: "action", label: "Action", type: "text" },
      { name: "note", label: "Note", type: "textarea", wide: true },
      { name: "applied_value", label: "Applied value", type: "text", wide: true },
      { name: "verified_on", label: "Verified on", type: "text" },
    ],
    defaults: { target: "", status: "open" },
  },

  delegates: {
    label: "Delegation",
    singular: "delegate",
    description: "Participants recorded in the Mongolian delegation planner.",
    titleField: "name_en",
    subtitleFields: ["title_en", "status"],
    fields: [
      { name: "order", label: "Sort order", type: "number" },
      { name: "name_mn", label: "Name (Mongolian)", type: "text", wide: true },
      { name: "name_en", label: "Name (English)", type: "text", wide: true },
      { name: "title_mn", label: "Title (Mongolian)", type: "textarea", wide: true },
      { name: "title_en", label: "Title (English)", type: "textarea", wide: true },
      { name: "status", label: "Status", type: "text" },
      { name: "recorded_role", label: "Recorded role", type: "text" },
    ],
    defaults: { name_mn: "", name_en: "" },
  },

  settings: {
    label: "Settings",
    singular: "setting",
    description:
      "Site configuration: conference meta, day overview, dashboard copy and the map geometry.",
    titleField: "label",
    subtitleFields: ["key"],
    fields: [
      { name: "key", label: "Key", type: "text" },
      { name: "label", label: "Label", type: "text", wide: true },
      { name: "value", label: "Value", type: "json", wide: true },
    ],
    defaults: { key: "new_setting", label: "New setting", value: {} },
  },
};
