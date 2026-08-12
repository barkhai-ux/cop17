import raw from "@/data/cop17-deputy-pm-programme.json";

/* ------------------------------------------------------------------ *
 * The newsroom. Unlike the programme, none of this comes from Convex:
 * the delegation schedule arrived as one Mongolian document and the
 * pavilion renders as three files, so both are held here as written and
 * shaped into the shape the page renders.
 * ------------------------------------------------------------------ */

export type NewsLanguage = "mn" | "en";

/** Both languages of one string. Mongolian is the original throughout. */
export type Bilingual = { mn: string; en: string };

export function pick(text: Bilingual, lang: NewsLanguage) {
  return lang === "mn" ? text.mn : text.en;
}

/* ------------------------------------------------------------------ *
 * Tags. The source document names no categories, so each line is read
 * for what kind of appearance it describes — first rule wins.
 * ------------------------------------------------------------------ */

export type EntryTag = "opening" | "pavilion" | "water" | "press" | "other";

export const TAG_LABEL: Record<EntryTag, Bilingual> = {
  opening: { mn: "Нээлт", en: "Opening" },
  pavilion: { mn: "Павильон", en: "Pavilion" },
  water: { mn: "Усны өдөр", en: "Water Day" },
  press: { mn: "Хэвлэл", en: "Press" },
  other: { mn: "Хөтөлбөр", en: "Programme" },
};

/** Same hues the programme uses for its categories, so the two agree. */
export const TAG_COLOR: Record<EntryTag, string> = {
  opening: "#7fd2de",
  pavilion: "#e9b45a",
  water: "#3b7fb4",
  press: "#e0708f",
  other: "#9dc2cb",
};

const TAG_RULES: [RegExp, EntryTag][] = [
  [/хэвлэл/i, "press"],
  [/павильон|гэр өргөө/i, "pavilion"],
  [/усны өдөр|water/i, "water"],
  [/нээл|opening/i, "opening"],
];

function tagFor(program: string): EntryTag {
  for (const [pattern, tag] of TAG_RULES) {
    if (pattern.test(program)) return tag;
  }
  return "other";
}

/* ------------------------------------------------------------------ *
 * The delegation programme.
 * ------------------------------------------------------------------ */

export type ProgrammeEntry = {
  id: number;
  /** ISO date, e.g. "2026-08-17". The source writes it "2026.08.17". */
  date: string;
  /** Zero-padded, so the times line up in a column. */
  start: string;
  end: string;
  startAt: Date;
  endAt: Date;
  text: Bilingual;
  tag: EntryTag;
};

/**
 * The English side of each line. The source document is Mongolian only —
 * these are translations of it, not a second official text, and they are
 * keyed by id so a change to the JSON never silently re-pairs them.
 */
const TRANSLATIONS: Record<number, string> = {
  1: "Deputy Prime Minister N.Nomtoibayar delivers remarks at the opening of the Blue Zone.",
  2: "Deputy Prime Minister N.Nomtoibayar attends the opening of the Mongolia Pavilion.",
  3: "Deputy Prime Minister N.Nomtoibayar attends the opening ceremony of Mongolia's ger pavilion.",
  4: "Deputy Prime Minister N.Nomtoibayar attends the opening of the Green Zone.",
  5: "Deputy Prime Minister N.Nomtoibayar attends the opening of the High-Level Segment.",
  6: "Deputy Prime Minister N.Nomtoibayar opens Water Day with remarks.",
  7: "Deputy Prime Minister N.Nomtoibayar delivers remarks at the high-level event “Water Forward: Investing in Droughts at Scale”.",
  8: "Deputy Prime Minister N.Nomtoibayar closes Water Day.",
  9: "Deputy Prime Minister N.Nomtoibayar takes part in a press conference.",
  10: "Deputy Prime Minister N.Nomtoibayar opens the high-level opening with remarks.",
};

/** "9:00" → "09:00", so every row is the same width in the time column. */
function pad(time: string) {
  const [h, m] = time.trim().split(":");
  return `${h.padStart(2, "0")}:${(m ?? "00").padStart(2, "0")}`;
}

function toIsoDate(date: string) {
  return date.trim().replaceAll(".", "-");
}

export const PROGRAMME_TITLE: Bilingual = {
  mn: raw.title,
  en: "The programme of the Deputy Prime Minister of Mongolia, N.Nomtoibayar, at the 17th session of the Conference of the Parties to the UN Convention to Combat Desertification",
};

/** Every line of the source document, earliest first. */
export const PROGRAMME: ProgrammeEntry[] = raw.events
  .map((event): ProgrammeEntry => {
    const date = toIsoDate(event.date);
    const [start, end] = event.time.split("-").map(pad);
    return {
      id: event.id,
      date,
      start,
      end,
      startAt: new Date(`${date}T${start}:00`),
      endAt: new Date(`${date}T${end}:00`),
      text: { mn: event.program, en: TRANSLATIONS[event.id] ?? event.program },
      tag: tagFor(event.program),
    };
  })
  .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));

export type ProgrammeDay = { date: string; entries: ProgrammeEntry[] };

/** The programme spread over the four days it touches. */
export function programmeByDay(entries = PROGRAMME): ProgrammeDay[] {
  const days: ProgrammeDay[] = [];
  for (const entry of entries) {
    const last = days.at(-1);
    if (last && last.date === entry.date) last.entries.push(entry);
    else days.push({ date: entry.date, entries: [entry] });
  }
  return days;
}

export type EntryStatus = "live" | "upcoming" | "done";

export function entryStatus(entry: ProgrammeEntry, now: Date): EntryStatus {
  const t = now.getTime();
  if (t >= entry.endAt.getTime()) return "done";
  if (t >= entry.startAt.getTime()) return "live";
  return "upcoming";
}

const DATE_LOCALE: Record<NewsLanguage, string> = { mn: "mn-MN", en: "en-GB" };

export function formatDay(iso: string, lang: NewsLanguage) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(DATE_LOCALE[lang], {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/* ------------------------------------------------------------------ *
 * The stories. Two for now: the pavilion, which the renders show, and
 * the delegation programme the JSON holds.
 * ------------------------------------------------------------------ */

export type NewsImage = {
  src: string;
  width: number;
  height: number;
  caption: Bilingual;
};

export const PAVILION_IMAGES: NewsImage[] = [
  {
    src: "/news/ger-pavilion-front.jpg",
    width: 1600,
    height: 1015,
    caption: {
      mn: "Гэрийн хана, тооно, уньдыг барилгын хэмжээнд буулгасан павильоны нүүр тал. Ханын дагуух дэлгэцүүд цөлжилт, ган гачиг, усны төслүүдийг харуулна.",
      en: "The pavilion frontage, with the ger's lattice wall, crown and roof poles built at architectural scale. Screens along the wall carry desertification, drought and water projects.",
    },
  },
  {
    src: "/news/ger-pavilion-interior.jpg",
    width: 1600,
    height: 1015,
    caption: {
      mn: "Дотор тал: үзэсгэлэнгийн тайлбар самбарууд монгол, англи хоёр хэлээр, гол хэсэгт хүлээн авалтын ширээ, уламжлалт эдлэлүүд.",
      en: "Inside: exhibition panels captioned in Mongolian and English, with the reception table and traditional objects at the centre.",
    },
  },
  {
    src: "/news/ger-pavilion-aerial.jpg",
    width: 1600,
    height: 1015,
    caption: {
      mn: "Дээрээс харсан байдал — уньнууд тооноос цацарч, доор нь уулзалтын ширээ, үзүүлэнгийн тавцангууд байрлана.",
      en: "Seen from above — the roof poles fan out from the crown over the meeting table and the display plinths beneath.",
    },
  },
];

export const EMERGENCY_IMAGE: NewsImage = {
  src: "/news/emergency-plan.jpg",
  width: 751,
  height: 506,
  caption: {
    mn: "Цэнхэр бүсэд гал түймэр гарсан үед гал унтраах, нүүлгэн шилжүүлэх хариу арга хэмжээний төлөвлөгөө: гарц, түр цугларах талбай, хүчний байршил.",
    en: "The plan for fire response and evacuation in the Blue Zone: exits, temporary assembly areas and where each unit stands.",
  },
};

/**
 * The counts as they were given. What each row counts is not written on the
 * source, so the column is headed plainly and nothing is inferred — the
 * Mongolian labels are the record.
 */
export type CountRow = { label: Bilingual; value: number };

export const EMERGENCY_COUNTS: CountRow[] = [
  { label: { mn: "ОБЕГ", en: "NEMA" }, value: 24 },
  { label: { mn: "Стандарт", en: "Standards" }, value: 13 },
  { label: { mn: "Чөлөөт бүсүүд", en: "Free zones" }, value: 6 },
  {
    label: {
      mn: "ОБЕГ аюулгүй ажиллагааны хүрээнд",
      en: "NEMA — within safety operations",
    },
    value: 59,
  },
  {
    label: { mn: "Ажлын албанаас", en: "From the working office" },
    value: 32,
  },
];

export type Story = {
  slug: string;
  kicker: Bilingual;
  title: Bilingual;
  /** The standfirst under the headline. */
  lead: Bilingual;
  /** Body paragraphs, in order. */
  body: Bilingual[];
};

export const EMERGENCY_STORY: Story = {
  slug: "emergency-plan",
  kicker: { mn: "Аюулгүй байдал", en: "Safety" },
  title: {
    mn: "Цэнхэр бүсийн гал түймэр, нүүлгэн шилжүүлэлтийн төлөвлөгөө",
    en: "Fire and evacuation plan for the Blue Zone",
  },
  lead: {
    mn: "Гарц, түр цугларах талбай, хүчний байршлыг зураглалд тэмдэглэсэн бөгөөд нийт 10 бүлэг, 8 автомашин, 59 алба хаагч ажиллана.",
    en: "The map marks the exits, the temporary assembly areas and where each unit stands: 10 groups, 8 vehicles and 59 personnel in all.",
  },
  body: [],
};

export const PROGRAMME_STORY: Story = {
  slug: "deputy-pm-programme",
  kicker: { mn: "Төлөөлөгчдийн хөтөлбөр", en: "Delegation programme" },
  title: {
    mn: "Шадар сайд Н.Номтойбаярын COP17 дахь хөтөлбөр",
    en: "Deputy Prime Minister N.Nomtoibayar's COP17 programme",
  },
  lead: {
    mn: "Цэнхэр болон ногоон бүсийн нээлтээс эхлээд Усны өдрийн хаалт, хэвлэлийн бага хурал хүртэл — арван арга хэмжээ, дөрвөн өдөрт.",
    en: "From the openings of the Blue and Green Zones to the close of Water Day and the press conference — ten appearances across four days.",
  },
  body: [
    {
      mn: "Доорх жагсаалт нь албан ёсны хөтөлбөрийн баримт бичигт байгаагаар нь орсон болно. Цаг, байрлал өөрчлөгдөж болзошгүй тул арга хэмжээ болохын өмнө хөтөлбөрийн хуудаснаас шалгана уу.",
      en: "The list below follows the official programme document as written. Times and rooms may still change, so check the programme page before an event.",
    },
  ],
};
