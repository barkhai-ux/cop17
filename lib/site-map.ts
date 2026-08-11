/**
 * The printed COP17 "General map / Ерөнхий газрын зураг", traced block by
 * block so the site can be drawn — and clicked — rather than scanned.
 *
 * Every coordinate below is in the printed sheet's own pixels; the SVG takes
 * `MAP_VIEW` as its viewBox, so a number here is a number there. Nothing in
 * this file is derived from the database: it is the drawing. Names, room
 * ranges and session counts come from Convex at render time, and a venue is
 * joined to its block by the marker number they share.
 */

export const MAP_VIEW = { x: 96, y: 152, w: 1462, h: 428 };

/**
 * The sheet is printed dark on white; the dashboard is the other way round.
 * The drawing keeps the print's zone colours — they are how a delegate knows
 * Zone C from Zone D — and takes everything else from the site's own surface
 * ladder in `globals.css`, so the map sits on the page rather than on top of
 * it.
 */
export const MAP_COLOR = {
  /** The perimeter wall: one step below the card it sits on. */
  wall: "#092c49",
  /** Buildings the print leaves white. */
  panel: "#2f6a80",
  /** The two domes and the green-zone gate, darkest on the printed sheet. */
  dome: "#1d5068",
  /** Paving. */
  plaza: "#1a4f7a",
  plazaSoft: "#215c8c",
  ink: "#eaf6f8",
  zoneA: "#3aa9bd",
  zoneB: "#3b7fb4",
  zoneC: "#b8564b",
  zoneD: "#3d8f74",
  amber: "#e9b45a",
} as const;

/**
 * The perimeter wall. One path, two subpaths, even-odd filled: the outside of
 * the wall and the site inside it. The site is open along the top — the wall
 * only runs down the west side, along the south edge, and back up the east
 * side, where it sweeps in on the diagonal that carries the visitor entrance.
 */
export const SITE_WALL = `
M 107 160 L 107 392 L 121 447 L 121 556 L 1252 556
C 1330 540 1420 490 1545 400 L 1545 272 L 1504 258 L 1504 160 Z
M 167 160 L 167 411 L 136 411 L 136 443 L 167 443 L 167 531
C 167 543 155 545 143 545 L 1240 545
C 1300 520 1380 470 1486 392 L 1486 160 Z
`;

/** The bottom edge of the wall, drawn as one band so the corner reads round. */
export const SITE_WALL_FOOT = { x: 121, y: 545, w: 1130, h: 23, r: 11 };

type Plaza = { x: number; y: number; w: number; h: number; r?: number };

/**
 * The paved areas between the buildings. Decorative: they carry the pattern
 * on the printed sheet and nothing else, so they are not selectable.
 */
export const PLAZAS: Plaza[] = [
  { x: 303, y: 161, w: 1180, h: 54, r: 10 },
  { x: 303, y: 215, w: 108, h: 90, r: 10 },
  { x: 442, y: 213, w: 70, h: 120, r: 10 },
  { x: 1290, y: 168, w: 196, h: 44, r: 10 },
  { x: 1420, y: 212, w: 66, h: 300, r: 10 },
  { x: 1290, y: 348, w: 66, h: 60, r: 10 },
  { x: 175, y: 330, w: 95, h: 26, r: 10 },
  { x: 175, y: 378, w: 95, h: 130, r: 10 },
  { x: 440, y: 487, w: 317, h: 14, r: 7 },
  { x: 440, y: 509, w: 542, h: 16, r: 8 },
  { x: 884, y: 455, w: 340, h: 46, r: 8 },
  { x: 1027, y: 502, w: 197, h: 22, r: 8 },
  { x: 764, y: 189, w: 256, h: 16, r: 8 },
  { x: 1027, y: 189, w: 256, h: 16, r: 8 },
  { x: 633, y: 205, w: 94, h: 14, r: 7 },
];

/** The central walkway, from the west gate to the shuttle drop-off. */
export const CONCOURSE = { x: 170, y: 337, w: 1120, h: 25, r: 12 };

/** Patterned service blocks with no marker number of their own. */
export const SERVICE_BLOCKS: Plaza[] = [
  { x: 733, y: 227, w: 26, h: 88, r: 8 },
  { x: 1289, y: 232, w: 62, h: 22, r: 10 },
];

export type FacilityKind =
  | "parking"
  | "smoking"
  | "restroom"
  | "shuttle"
  | "coffee"
  | "eatery"
  | "reception"
  | "aid"
  | "meditation"
  | "computer"
  | "media";

/** Where each service icon sits on the sheet, by its centre. */
export const MAP_FACILITIES: { kind: FacilityKind; x: number; y: number }[] = [
  { kind: "parking", x: 134, y: 305 },
  { kind: "parking", x: 134, y: 485 },
  { kind: "parking", x: 1326, y: 475 },
  { kind: "parking", x: 1512, y: 332 },

  { kind: "restroom", x: 348, y: 208 },
  { kind: "restroom", x: 565, y: 212 },
  { kind: "restroom", x: 794, y: 195 },
  { kind: "restroom", x: 992, y: 195 },
  { kind: "restroom", x: 1057, y: 195 },
  { kind: "restroom", x: 1252, y: 195 },
  { kind: "restroom", x: 1320, y: 243 },
  { kind: "restroom", x: 1432, y: 337 },
  { kind: "restroom", x: 334, y: 521 },
  { kind: "restroom", x: 475, y: 495 },
  { kind: "restroom", x: 695, y: 498 },
  { kind: "restroom", x: 925, y: 468 },
  { kind: "restroom", x: 1185, y: 510 },

  { kind: "smoking", x: 456, y: 495 },
  { kind: "smoking", x: 1040, y: 507 },
  { kind: "smoking", x: 1432, y: 310 },

  { kind: "shuttle", x: 320, y: 350 },
  { kind: "shuttle", x: 1237, y: 350 },
  { kind: "coffee", x: 502, y: 350 },
  { kind: "coffee", x: 687, y: 350 },
  { kind: "coffee", x: 870, y: 350 },
  { kind: "coffee", x: 1055, y: 350 },
];

export type MapBlock = {
  /** Marker number, shared with the venue's `number` in the database. */
  number: number;
  shape:
    | { kind: "rect"; x: number; y: number; w: number; h: number; r: number }
    | { kind: "circle"; cx: number; cy: number; r: number };
  /** Which of `MAP_COLOR` fills the block. */
  fill: keyof typeof MAP_COLOR;
  /**
   * White type on the block's own ground. `size` is the printed cap height of
   * the English line; the Mongolian line under it runs at `sizeMn`. Both have
   * to be set per block — a circle and a 256-wide zone hold very different
   * amounts of text.
   */
  label: {
    x: number;
    y: number;
    en: string[];
    mn: string[];
    size?: number;
    sizeMn?: number;
  };
  badge: { x: number; y: number };
  /** Service icons drawn inside the block. */
  icons?: { kind: FacilityKind; x: number; y: number }[];
};

export const MAP_BLOCKS: MapBlock[] = [
  {
    number: 1,
    shape: { kind: "rect", x: 172, y: 159, w: 126, h: 158, r: 12 },
    fill: "panel",
    label: {
      x: 235,
      y: 246,
      en: ["Registration", "and Security"],
      mn: ["Бүртгэлийн хэсэг"],
      size: 12.5,
      sizeMn: 9,
    },
    badge: { x: 235, y: 217 },
    icons: [{ kind: "aid", x: 235, y: 288 }],
  },
  {
    number: 2,
    shape: { kind: "circle", cx: 381, cy: 260, r: 51 },
    fill: "dome",
    label: {
      x: 381,
      y: 282,
      en: ["Host country house"],
      mn: ["Зохион байгуулагч", "орны танхим"],
      size: 10.5,
      sizeMn: 8,
    },
    badge: { x: 381, y: 257 },
  },
  {
    number: 3,
    shape: { kind: "circle", cx: 565, cy: 261, r: 48 },
    fill: "dome",
    label: {
      x: 565,
      y: 282,
      en: ["Action dome"],
      mn: ["Хэлэлцүүлгийн", "өргөө"],
      size: 11,
      sizeMn: 8,
    },
    badge: { x: 565, y: 257 },
  },
  {
    number: 4,
    shape: { kind: "rect", x: 633, y: 227, w: 94, h: 88, r: 8 },
    fill: "amber",
    label: { x: 680, y: 279, en: ["Food court"], mn: ["Хоолны заал"], size: 12, sizeMn: 8.5 },
    badge: { x: 680, y: 255 },
    icons: [{ kind: "eatery", x: 680, y: 301 }],
  },
  {
    number: 5,
    shape: { kind: "rect", x: 440, y: 395, w: 317, h: 88, r: 8 },
    fill: "zoneA",
    label: {
      x: 598,
      y: 444,
      en: ["Zone A"],
      mn: ["Уулзалтын танхим - A"],
      size: 15,
      sizeMn: 10,
    },
    badge: { x: 598, y: 419 },
    icons: [
      { kind: "aid", x: 589, y: 470 },
      { kind: "computer", x: 608, y: 470 },
    ],
  },
  {
    number: 6,
    shape: { kind: "rect", x: 1027, y: 394, w: 190, h: 102, r: 8 },
    fill: "zoneB",
    label: {
      x: 1122,
      y: 440,
      en: ["Zone B"],
      mn: ["Уулзалтын танхим - B"],
      size: 15,
      sizeMn: 10,
    },
    badge: { x: 1122, y: 415 },
    icons: [{ kind: "computer", x: 1122, y: 478 }],
  },
  {
    number: 7,
    shape: { kind: "rect", x: 1027, y: 209, w: 256, h: 105, r: 8 },
    fill: "zoneC",
    label: {
      x: 1155,
      y: 256,
      en: ["Zone C"],
      mn: ["Уулзалтын танхим - C"],
      size: 15,
      sizeMn: 10,
    },
    badge: { x: 1155, y: 232 },
    icons: [
      { kind: "media", x: 1130, y: 295 },
      { kind: "computer", x: 1147, y: 295 },
      { kind: "aid", x: 1164, y: 295 },
      { kind: "meditation", x: 1181, y: 295 },
    ],
  },
  {
    number: 8,
    shape: { kind: "rect", x: 764, y: 209, w: 256, h: 105, r: 8 },
    fill: "zoneD",
    label: {
      x: 892,
      y: 256,
      en: ["Zone D"],
      mn: ["Уулзалтын танхим - D"],
      size: 15,
      sizeMn: 10,
    },
    badge: { x: 892, y: 232 },
  },
  {
    number: 9,
    shape: { kind: "rect", x: 1290, y: 350, w: 127, h: 79, r: 10 },
    fill: "panel",
    label: {
      x: 1353,
      y: 397,
      en: ["Plenary hall"],
      mn: ["Үндсэн хуралдааны танхим"],
      size: 12,
      sizeMn: 8,
    },
    badge: { x: 1353, y: 372 },
  },
  {
    number: 10,
    shape: { kind: "rect", x: 1290, y: 263, w: 127, h: 78, r: 10 },
    fill: "panel",
    label: {
      x: 1353,
      y: 310,
      en: ["Main committee room"],
      mn: ["Үндсэн хорооны", "хурлын танхим"],
      size: 11,
      sizeMn: 8,
    },
    badge: { x: 1353, y: 286 },
  },
  {
    number: 11,
    shape: { kind: "rect", x: 1225, y: 391, w: 60, h: 103, r: 14 },
    fill: "panel",
    label: { x: 1255, y: 462, en: ["VIP lounge"], mn: ["VIP лоунж"], size: 10, sizeMn: 7 },
    badge: { x: 1255, y: 432 },
  },
  {
    number: 12,
    shape: { kind: "rect", x: 895, y: 394, w: 127, h: 61, r: 8 },
    fill: "amber",
    label: { x: 958, y: 434, en: ["Buffet area"], mn: ["Буфет хоолны хэсэг"], size: 12, sizeMn: 8 },
    badge: { x: 958, y: 413 },
  },
  {
    number: 13,
    shape: { kind: "rect", x: 812, y: 470, w: 88, h: 82, r: 11 },
    fill: "dome",
    label: {
      x: 856,
      y: 518,
      en: ["Green zone", "entry"],
      mn: ["Ногоон бүс рүү", "нэвтрэх цэг"],
      size: 9.5,
      sizeMn: 7,
    },
    badge: { x: 856, y: 492 },
  },
  {
    number: 14,
    shape: { kind: "rect", x: 238, y: 393, w: 194, h: 115, r: 12 },
    fill: "panel",
    label: {
      x: 335,
      y: 462,
      en: ["Delegation pavillion"],
      mn: ["Төлөөлөгчдийн павильон"],
      size: 12.5,
      sizeMn: 9,
    },
    badge: { x: 335, y: 428 },
  },
];

/**
 * The printed map legend. `en`/`mn` are the sheet's own wording, kept here so
 * the legend still reads correctly for a venue the database has never heard
 * of; a venue that does exist there overrides the name.
 */
export const MAP_LEGEND: {
  number: number;
  en: string;
  mn: string;
  details?: { en: string; mn?: string; rooms?: string }[];
}[] = [
  { number: 1, en: "Registration and Security", mn: "Бүртгэлийн хэсэг" },
  { number: 2, en: "Host country house", mn: "Зохион байгуулагч орны танхим" },
  { number: 3, en: "Action dome", mn: "Хэлэлцүүлгийн өргөө" },
  { number: 4, en: "Food court", mn: "Хоолны заал" },
  {
    number: 5,
    en: "Zone A",
    mn: "Уулзалтын танхим A",
    details: [
      { en: "Meeting rooms", mn: "Уулзалтын танхимууд", rooms: "MET-1 to MET-10" },
    ],
  },
  {
    number: 6,
    en: "Zone B",
    mn: "Уулзалтын танхим B",
    details: [
      { en: "Meeting rooms", mn: "Уулзалтын танхимууд", rooms: "MET-11 to MET-15" },
      { en: "UN offices", mn: "НҮБ-ын оффисууд" },
      { en: "Bilateral meeting rooms", mn: "Хоёр талт уулзалтын өрөө", rooms: "BL-01 to BL-07" },
      { en: "Reception · Coffee shop", mn: "Ресепшн · Кофе шоп" },
    ],
  },
  {
    number: 7,
    en: "Zone C",
    mn: "Уулзалтын танхим C",
    details: [
      { en: "Meeting rooms", mn: "Уулзалтын танхимууд", rooms: "MET-16 to MET-20" },
      { en: "ICT offices", mn: "МХХТ-ийн оффис", rooms: "O-21 to O-24" },
      { en: "Offices of Heads of Agencies", mn: "Удирдлагуудын оффисууд", rooms: "O-25 to O-40" },
      { en: "Media center", mn: "Медиа төв" },
      { en: "Document distribution & reproduction", mn: "Баримт бичгийн төв" },
      { en: "DSA office · Host country", mn: "DSA оффис · Зохион байгуулагч орон" },
      { en: "Computer & Business center", mn: "Компьютерийн төв & Бизнес төв" },
      { en: "Meditation room · Nursing room", mn: "Бясалгалын өрөө · Сааливрын өрөө" },
    ],
  },
  {
    number: 8,
    en: "Zone D",
    mn: "Уулзалтын танхим D",
    details: [
      { en: "Meeting rooms", mn: "Уулзалтын танхимууд", rooms: "MET-21 to MET-31" },
    ],
  },
  { number: 9, en: "Plenary hall", mn: "Үндсэн хуралдааны танхим" },
  { number: 10, en: "Main committee room", mn: "Үндсэн хорооны хурлын танхим" },
  { number: 11, en: "VIP lounge", mn: "VIP лоунж" },
  { number: 12, en: "Buffet area", mn: "Буфет хоолны хэсэг" },
  { number: 13, en: "Green zone entry", mn: "Ногоон бүс рүү нэвтрэх цэг" },
  { number: 14, en: "Delegation pavillion", mn: "Төлөөлөгчдийн павильон" },
];

/** The sheet's icon legend, in its printed order. */
export const ICON_LEGEND: { kind: FacilityKind; en: string; mn: string }[] = [
  { kind: "parking", en: "Parking", mn: "Зогсоол" },
  { kind: "reception", en: "Reception", mn: "Ресепшн" },
  { kind: "smoking", en: "Smoking spot", mn: "Тамхи татах цэг" },
  { kind: "aid", en: "First aid", mn: "Анхны тусламжийн цэг" },
  { kind: "restroom", en: "Public restroom", mn: "Ариун цэврийн байгууламж" },
  { kind: "meditation", en: "Meditation room", mn: "Бясалгалын өрөө" },
  { kind: "shuttle", en: "Shuttle bus", mn: "Шаттл автобус" },
  {
    kind: "computer",
    en: "Computer center & Business center",
    mn: "Компьютерийн төв & Бизнес төв",
  },
  { kind: "coffee", en: "Coffee corner", mn: "Кофены булан" },
  { kind: "media", en: "Media center", mn: "Медиа төв" },
  { kind: "eatery", en: "Eatery spot", mn: "Хооллох цэг" },
];
