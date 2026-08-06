"use client";

import { useEffect, useRef, useState } from "react";
import {
  sessionTitle,
  speakerDetail,
  speakerInitials,
  speakerName,
  type Language,
  type MnStrings,
  type ProgramData,
  type Session,
  type Speaker,
  type TitledPoint,
} from "@/lib/program";
import { durationMinutes, formatDuration, sessionStatus } from "@/lib/schedule";
import { StatusPill } from "./agenda-list";
import { useEdit } from "./edit-context";
import { EditableCombo, EditableStrings, EditableText } from "./editable";

/**
 * A part of the session that was just opened from the "add" panel at the foot
 * of the page. The panel is far from the field it reveals, so the field comes
 * to the editor: it scrolls into view and glows for a moment.
 */
function useReveal(flash: boolean) {
  const ref = useRef<HTMLElement | null>(null);
  const [lit, setLit] = useState(flash);

  useEffect(() => {
    if (!flash) return;
    ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = setTimeout(() => setLit(false), 1600);
    return () => clearTimeout(timer);
  }, [flash]);

  return {
    ref,
    className: lit ? " rounded-lg ring-2 ring-cop-cyan/50 ring-offset-0" : "",
  };
}

/** Wraps a revealed block that is not a `Section` — a header line, say. */
function Reveal({
  flash,
  children,
}: {
  flash: boolean;
  children: React.ReactNode;
}) {
  const { ref, className } = useReveal(flash);
  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} className={className}>
      {children}
    </div>
  );
}

function Section({
  title,
  flash = false,
  children,
}: {
  title: string;
  /** True right after the editor opened this section from the add panel. */
  flash?: boolean;
  children: React.ReactNode;
}) {
  const { ref, className } = useReveal(flash);
  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`mt-5${className}`}
    >
      <h3 className="text-[11px] font-semibold tracking-wide text-cop-muted uppercase">
        {title}
      </h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** Reads as an instruction to a Mongolian-speaking editor, not as a button. */
const MN_PLACEHOLDER = "Монгол орчуулга";

/** Marks which language a line is written in, while editing. */
function LangTag({ code }: { code: "EN" | "MN" }) {
  return (
    <span className="mt-1 shrink-0 rounded border border-cop-line/40 px-1 text-[9px] leading-4 font-bold text-cop-muted">
      {code}
    </span>
  );
}

/**
 * One value in both languages. Reading shows the language the visitor chose;
 * editing shows both lines, so a translation is never out of sight — but only
 * once there is something to translate, or an empty field would cost two rows.
 */
function Bilingual({
  en,
  mn,
  saveEn,
  saveMn,
  placeholder,
  isMn,
  multiline = false,
}: {
  en: string | null | undefined;
  mn: string | null | undefined;
  saveEn: (next: string) => void;
  saveMn: (next: string) => void;
  placeholder: string;
  isMn: boolean;
  multiline?: boolean;
}) {
  const { enabled } = useEdit();

  if (!enabled) return <>{isMn ? (mn ?? en) : en}</>;

  return (
    <span className="block">
      <span className="flex items-start gap-1.5">
        <LangTag code="EN" />
        <EditableText
          value={en}
          placeholder={placeholder}
          multiline={multiline}
          onSave={saveEn}
          className="min-w-0 flex-1"
        />
      </span>
      {(en || mn) && (
        <span className="flex items-start gap-1.5 text-cop-muted">
          <LangTag code="MN" />
          <EditableText
            value={mn}
            placeholder={MN_PLACEHOLDER}
            multiline
            onSave={saveMn}
            className="min-w-0 flex-1"
          />
        </span>
      )}
    </span>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2 text-sm leading-relaxed">
      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-cop-cyan" />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );
}

function Bullets({
  items,
  onSave,
  addLabel,
}: {
  items: string[];
  onSave: (next: string[]) => void;
  addLabel: string;
}) {
  return (
    <ul className="space-y-1.5">
      <EditableStrings
        items={items}
        onSave={onSave}
        addLabel={addLabel}
        render={(child, index) => <Bullet key={index}>{child}</Bullet>}
      />
    </ul>
  );
}

/** Drops one item from an array field, clearing the field when it empties. */
function without<T>(items: T[], index: number) {
  const next = items.filter((_, i) => i !== index);
  return next.length > 0 ? next : undefined;
}

function RemoveButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  const { enabled } = useEdit();
  if (!enabled) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="shrink-0 text-xs text-cop-muted/50 transition-colors hover:text-[#f0a99f]"
    >
      ✕
    </button>
  );
}

function TitledPoints({
  items,
  isMn,
  onSave,
}: {
  items: TitledPoint[];
  isMn: boolean;
  onSave: (next: TitledPoint[] | undefined) => void;
}) {
  const { enabled } = useEdit();

  const patch = (index: number, patchValue: Partial<TitledPoint>) =>
    onSave(
      items.map((item, i) => (i === index ? { ...item, ...patchValue } : item)),
    );

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((item, index) => {
        // A source uses either `title` or `heading`; keep whichever it chose.
        const headingKey = item.heading !== undefined ? "heading" : "title";
        const headingMnKey =
          headingKey === "heading" ? "heading_mn" : "title_mn";
        const points = isMn ? (item.points_mn ?? item.points) : item.points;

        return (
          <li key={index} className="rounded-lg bg-cop-panel/50 p-3">
            <p className="flex items-start gap-2 text-sm font-semibold">
              {item.label && (
                <span className="mr-1.5 text-cop-cyan">({item.label})</span>
              )}
              <span className="min-w-0 flex-1">
                <Bilingual
                  en={item.title ?? item.heading}
                  mn={item.title_mn ?? item.heading_mn}
                  isMn={isMn}
                  placeholder="Heading"
                  saveEn={(next) => patch(index, { [headingKey]: next })}
                  saveMn={(next) =>
                    patch(index, { [headingMnKey]: next || undefined })
                  }
                />
              </span>
              <RemoveButton
                label="Remove entry"
                onClick={() => onSave(without(items, index))}
              />
            </p>

            {(item.description || item.description_mn || enabled) && (
              <p className="mt-1 text-xs leading-relaxed text-cop-muted">
                <Bilingual
                  en={item.description}
                  mn={item.description_mn}
                  isMn={isMn}
                  multiline
                  placeholder="+ Description"
                  saveEn={(next) =>
                    patch(index, { description: next || undefined })
                  }
                  saveMn={(next) =>
                    patch(index, { description_mn: next || undefined })
                  }
                />
              </p>
            )}

            {enabled ? (
              <>
                {(item.points?.length ?? 0) > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    <EditableStrings
                      items={item.points ?? []}
                      addLabel="point"
                      onSave={(next) => patch(index, { points: next })}
                      render={(child, i) => (
                        <li
                          key={i}
                          className="flex gap-2 text-xs leading-relaxed text-cop-muted"
                        >
                          <LangTag code="EN" />
                          <span className="min-w-0 flex-1">{child}</span>
                        </li>
                      )}
                    />
                  </ul>
                )}
                {((item.points?.length ?? 0) > 0 ||
                  (item.points_mn?.length ?? 0) > 0) && (
                  <ul className="mt-1 space-y-1">
                    <EditableStrings
                      items={item.points_mn ?? []}
                      addLabel="Mongolian point"
                      onSave={(next) => patch(index, { points_mn: next })}
                      render={(child, i) => (
                        <li
                          key={i}
                          className="flex gap-2 text-xs leading-relaxed text-cop-muted"
                        >
                          <LangTag code="MN" />
                          <span className="min-w-0 flex-1">{child}</span>
                        </li>
                      )}
                    />
                  </ul>
                )}
              </>
            ) : (
              points &&
              points.length > 0 && (
                <ul className="mt-1.5 space-y-1">
                  {points.map((point, i) => (
                    <li
                      key={i}
                      className="flex gap-2 text-xs leading-relaxed text-cop-muted"
                    >
                      <span className="mt-1.5 size-1 shrink-0 rounded-full bg-cop-cyan/70" />
                      <span className="min-w-0 flex-1">{point}</span>
                    </li>
                  ))}
                </ul>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Chip({
  label,
  hint,
  en,
  mn,
  isMn,
  saveEn,
  saveMn,
  open = false,
  flash = false,
}: {
  label: string;
  /** What to type here, shown while the chip is empty. */
  hint?: string;
  en: string | null | undefined;
  mn?: string | null;
  isMn?: boolean;
  saveEn?: (next: string) => void;
  saveMn?: (next: string) => void;
  /** Show the chip even while empty, because the editor asked for it. */
  open?: boolean;
  flash?: boolean;
}) {
  const { ref, className } = useReveal(flash);
  if (!en && !mn && !open) return null;

  const placeholder = hint ?? label;

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`rounded-lg bg-cop-panel/60 px-3 py-2 text-xs${className}`}
    >
      <span className="block text-[10px] tracking-wide text-cop-muted uppercase">
        {label}
      </span>
      {saveEn && saveMn ? (
        <Bilingual
          en={en}
          mn={mn}
          isMn={!!isMn}
          placeholder={placeholder}
          saveEn={saveEn}
          saveMn={saveMn}
        />
      ) : saveEn ? (
        <EditableText value={en} placeholder={placeholder} onSave={saveEn} />
      ) : isMn ? (
        (mn ?? en)
      ) : (
        en
      )}
    </div>
  );
}

function SpeakerCard({
  speaker,
  lang,
  onPatch,
  onRemove,
}: {
  speaker: Speaker;
  lang: Language;
  onPatch: (patch: Partial<Speaker>) => void;
  onRemove: () => void;
}) {
  const { enabled } = useEdit();
  const detail = speakerDetail(speaker);

  return (
    <li className="flex gap-3 rounded-xl bg-cop-panel/50 p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cop-cyan/20 text-xs font-bold text-cop-cyan-soft">
        {speakerInitials(speaker)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 text-sm font-semibold">
            {enabled ? (
              <Bilingual
                en={speaker.name}
                mn={speaker.name_mn}
                isMn={lang === "mn"}
                placeholder="Name to be confirmed"
                saveEn={(next) => onPatch({ name: next || null })}
                saveMn={(next) => onPatch({ name_mn: next || null })}
              />
            ) : (
              speakerName(speaker, lang)
            )}
          </span>
          <RemoveButton label="Remove speaker" onClick={onRemove} />
        </span>

        {enabled ? (
          <>
            <span className="mt-0.5 block text-xs text-cop-muted">
              <EditableText
                value={speaker.title}
                placeholder="Job title"
                onSave={(next) => onPatch({ title: next || null })}
              />
              {" · "}
              <EditableText
                value={speaker.org}
                placeholder="Organization"
                onSave={(next) => onPatch({ org: next || null })}
              />
              {" · "}
              <EditableText
                value={speaker.country}
                placeholder="Country"
                onSave={(next) => onPatch({ country: next || null })}
              />
            </span>
            <span className="block text-xs text-cop-cyan-soft/80">
              <EditableText
                value={speaker.role}
                placeholder="Role in this session"
                onSave={(next) => onPatch({ role: next || null })}
              />
            </span>
          </>
        ) : (
          <>
            {detail && (
              <span className="block text-xs text-cop-muted">{detail}</span>
            )}
            {speaker.role && (
              <span className="block text-xs text-cop-cyan-soft/80">
                {speaker.role}
              </span>
            )}
          </>
        )}

        {speaker.note && (
          <span className="mt-1 block text-[11px] text-cop-muted/80 italic">
            {speaker.note}
          </span>
        )}
      </span>
    </li>
  );
}

/**
 * Everything known about one session, rendered as a single column so it works
 * both in the dashboard's right-hand pane and on its own page. Under /admin the
 * same markup becomes editable in place — nothing moves, nothing is duplicated.
 */
export function SessionBody({
  session,
  lang,
  now,
  data,
}: {
  session: Session;
  lang: Language;
  now: Date | null;
  data: ProgramData;
}) {
  const e = session.event;
  const mn = session.mn;
  const isMn = lang === "mn";
  const { enabled, patchEvent, createRoom, createBlock } = useEdit();
  /**
   * Fields the editor opened from the add panel. They hold nothing yet, so
   * they are not in the document — the first typed word puts them there.
   * The pane is keyed by session id, so this clears when the session changes.
   */
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());
  const [justOpened, setJustOpened] = useState<string | null>(null);

  const reveal = (field: string) => {
    setRevealed((current) => new Set(current).add(field));
    setJustOpened(field);
  };
  // The row's bar carries the room's hue, so the pane it grows into wears the
  // same one — the morph would otherwise change colour mid-flight.
  const color = session.trackColor;
  const venue = session.venue;
  const room = session.room;
  const status = now ? sessionStatus(session, now) : "upcoming";
  const title = sessionTitle(session, lang);
  const minutesToStart = now
    ? Math.round((session.startAt.getTime() - now.getTime()) / 60000)
    : null;

  const save = (patch: Record<string, unknown>) => patchEvent(e._id, patch);

  const saveEn = (field: string) => (next: string) =>
    save({ [field]: next || undefined });

  const saveMn = (field: keyof MnStrings) => (next: string) =>
    save({ mn: { ...(mn ?? {}), [field]: next || undefined } });

  const saveEnList = (field: string) => (next: string[]) =>
    save({ [field]: next.length > 0 ? next : undefined });

  const saveMnList = (field: keyof MnStrings) => (next: string[]) =>
    save({
      mn: { ...(mn ?? {}), [field]: next.length > 0 ? next : undefined },
    });

  const narrative: {
    label: string;
    /** Says what belongs here, in place of a bare "+ Field". */
    hint: string;
    en?: string;
    mn?: string;
    field: string;
    mnField?: keyof MnStrings;
  }[] = [
    {
      label: "Aim",
      hint: "What is this session trying to achieve?",
      en: e.aim,
      mn: mn?.aim,
      field: "aim",
      mnField: "aim",
    },
    {
      label: "About this session",
      hint: "A sentence or two for the programme",
      en: e.description,
      mn: mn?.summary,
      field: "description",
      mnField: "summary",
    },
    {
      label: "Focus",
      hint: "What the session concentrates on",
      en: e.focus,
      mn: mn?.focus,
      field: "focus",
      mnField: "focus",
    },
    {
      label: "Outcome",
      hint: "What the session should produce",
      en: e.outcome,
      mn: mn?.outcome,
      field: "outcome",
      mnField: "outcome",
    },
    {
      label: "Embedded moment",
      hint: "A ceremony or launch held inside this session",
      en: e.embedded_moment,
      mn: mn?.embedded_moment,
      field: "embedded_moment",
      mnField: "embedded_moment",
    },
    {
      label: "IDRO",
      hint: "How this session connects to IDRO",
      en: e.idro_note,
      mn: mn?.idro_note,
      field: "idro_note",
      mnField: "idro_note",
    },
    {
      label: "Delegations",
      hint: "Which delegations take part",
      en: e.delegations_note,
      mn: mn?.delegations_note,
      field: "delegations_note",
      mnField: "delegations_note",
    },
  ];

  const bulletSections: {
    label: string;
    items?: string[];
    mnItems?: string[];
    field: string;
    mnField?: keyof MnStrings;
  }[] = [
    {
      label: "Background",
      items: e.background_points,
      mnItems: mn?.background_points,
      field: "background_points",
      mnField: "background_points",
    },
    {
      label: "Objectives",
      items: e.objectives,
      mnItems: mn?.objectives,
      field: "objectives",
      mnField: "objectives",
    },
    {
      label: "Expected outcomes",
      items: e.expected_outcomes,
      mnItems: mn?.expected_outcomes,
      field: "expected_outcomes",
      mnField: "expected_outcomes",
    },
    {
      label: "Key elements",
      items: e.key_elements,
      mnItems: mn?.key_elements,
      field: "key_elements",
      mnField: "key_elements",
    },
    {
      label: "Focus areas",
      items: e.focus_areas,
      mnItems: mn?.focus_areas,
      field: "focus_areas",
      mnField: "focus_areas",
    },
    {
      label: "Topics",
      items: e.topics,
      mnItems: mn?.topics,
      field: "topics",
      mnField: "topics",
    },
    {
      label: "Features",
      items: e.features,
      mnItems: mn?.features,
      field: "features",
      mnField: "features",
    },
    {
      label: "Key moments",
      items: e.key_moments,
      mnItems: mn?.key_moments,
      field: "key_moments",
      mnField: "key_moments",
    },
    {
      label: "Guiding questions",
      items: e.guiding_questions,
      mnItems: mn?.guiding_questions,
      field: "guiding_questions",
      mnField: "guiding_questions",
    },
    {
      label: "Key questions",
      items: e.key_questions,
      mnItems: mn?.key_questions,
      field: "key_questions",
      mnField: "key_questions",
    },
    {
      label: "IDRO case studies",
      items: e.idro_case_studies,
      mnItems: mn?.idro_case_studies,
      field: "idro_case_studies",
      mnField: "idro_case_studies",
    },
    {
      label: "Key partners",
      items: e.key_partners,
      mnItems: mn?.key_partners,
      field: "key_partners",
      mnField: "key_partners",
    },
  ];

  const titledSections: {
    label: string;
    items?: TitledPoint[];
    field: string;
  }[] = [
    { label: "Key topics", items: e.key_topics, field: "key_topics" },
    {
      label: "GISDS elements",
      items: e.gisds_elements,
      field: "gisds_elements",
    },
    {
      label: "Background",
      items: e.background_sections,
      field: "background_sections",
    },
  ];

  /** What the reader sees for a list, once the language is applied. */
  const shownItems = (section: (typeof bulletSections)[number]) =>
    isMn ? (section.mnItems ?? section.items) : section.items;

  const speakers = e.speakers;
  const agenda = e.agenda ?? [];

  // A session that has filled in ten of its thirty possible fields should look
  // like ten fields, not thirty. Anything empty is folded into the panel at the
  // foot of the page and only appears here once the editor asks for it.
  const isOpen = (field: string) => revealed.has(field);

  const addable: {
    key: string;
    label: string;
    group: string;
    empty: boolean;
  }[] = [
    {
      key: "subtitle",
      label: "Subtitle",
      group: "Details",
      empty: !e.subtitle && !mn?.subtitle,
    },
    {
      key: "access",
      label: "Access",
      group: "Details",
      empty: !e.access && !mn?.access,
    },
    {
      key: "format",
      label: "Format",
      group: "Details",
      empty: !e.format && !mn?.format,
    },
    {
      key: "audience",
      label: "Audience",
      group: "Details",
      empty: !e.audience && !mn?.audience,
    },
    ...narrative.map((item) => ({
      key: item.field,
      label: item.label,
      group: "Details",
      empty: !item.en && !item.mn,
    })),
    {
      key: "organizers",
      label: "Organizers",
      group: "Lists",
      empty: !e.organizers?.length && !mn?.organizers,
    },
    ...bulletSections.map((section) => ({
      key: section.field,
      label: section.label,
      group: "Lists",
      empty: !section.items?.length && !section.mnItems?.length,
    })),
    {
      key: "agenda",
      label: "Running order",
      group: "People and timing",
      empty: agenda.length === 0,
    },
    {
      key: "speakers",
      label: "Speakers",
      group: "People and timing",
      empty: speakers.length === 0,
    },
  ];

  const missing = enabled
    ? addable.filter((item) => item.empty && !isOpen(item.key))
    : [];
  const addGroups = ["Details", "Lists", "People and timing"].filter((group) =>
    missing.some((item) => item.group === group),
  );

  const roomOptions = data.rooms.map((r) => ({
    value: r.roomId,
    label: isMn ? (r.name_mn ?? r.name_en) : r.name_en,
  }));
  const blockOptions = data.timeBlocks.map((block) => ({
    value: block.blockId,
    label: block.label,
  }));

  return (
    <article>
      <header
        className="rounded-t-2xl border-b border-cop-line/30 px-5 py-4"
        style={{
          background: `linear-gradient(180deg, ${color}26, transparent)`,
        }}
      >
        <div className="flex flex-wrap items-center gap-2 empty:hidden">
          <StatusPill status={status} />
          {(e.access || mn?.access || isOpen("access")) && (
            <Reveal flash={justOpened === "access"}>
              <span className="rounded-full border border-[#b8564b] px-2 py-0.5 text-[10px] font-semibold text-[#e08a80] uppercase">
                <Bilingual
                  en={e.access}
                  mn={mn?.access}
                  isMn={isMn}
                  placeholder="Who may attend"
                  saveEn={saveEn("access")}
                  saveMn={saveMn("access")}
                />
              </span>
            </Reveal>
          )}
        </div>

        <h2 className="mt-2 text-xl leading-snug font-bold">
          {enabled ? (
            <Bilingual
              en={e.title}
              mn={mn?.title ?? e.title_mn}
              isMn={isMn}
              placeholder="Session title"
              saveEn={saveEn("title")}
              saveMn={saveMn("title")}
            />
          ) : (
            title.text
          )}
        </h2>

        {(e.subtitle || mn?.subtitle || isOpen("subtitle")) && (
          <Reveal flash={justOpened === "subtitle"}>
            <p className="mt-1 text-sm text-cop-cyan-soft">
              <Bilingual
                en={e.subtitle}
                mn={mn?.subtitle}
                isMn={isMn}
                placeholder="A short line under the title"
                saveEn={saveEn("subtitle")}
                saveMn={saveMn("subtitle")}
              />
            </p>
          </Reveal>
        )}

        <p className="mt-1 text-xs text-cop-muted">
          <Bilingual
            en={e.theme}
            mn={mn?.theme}
            isMn={isMn}
            placeholder="Theme"
            saveEn={saveEn("theme")}
            saveMn={saveMn("theme")}
          />
        </p>

        {/* Who is running the session belongs with its title, not below the
            detail sections. */}
        {(e.organizers?.length || mn?.organizers || isOpen("organizers")) && (
          <Reveal flash={justOpened === "organizers"}>
            <div className="mt-3 border-t border-cop-line/25 pt-2.5">
              <p className="text-[10px] font-semibold tracking-wide text-cop-muted uppercase">
                Organizers
              </p>
              <div className="mt-1.5 text-sm">
                {enabled ? (
                  <>
                    <div className="flex items-start gap-1.5">
                      <LangTag code="EN" />
                      <div className="min-w-0 flex-1">
                        <Bullets
                          items={e.organizers ?? []}
                          addLabel="organizer"
                          onSave={saveEnList("organizers")}
                        />
                      </div>
                    </div>
                    {(e.organizers?.length || mn?.organizers) && (
                      <div className="mt-2 flex items-start gap-1.5 text-cop-muted">
                        <LangTag code="MN" />
                        <EditableText
                          value={mn?.organizers}
                          placeholder={MN_PLACEHOLDER}
                          multiline
                          onSave={saveMn("organizers")}
                          className="min-w-0 flex-1"
                        />
                      </div>
                    )}
                  </>
                ) : isMn && mn?.organizers ? (
                  <p>{mn.organizers}</p>
                ) : (
                  <Bullets
                    items={e.organizers ?? []}
                    addLabel="organizer"
                    onSave={saveEnList("organizers")}
                  />
                )}
              </div>
            </div>
          </Reveal>
        )}
      </header>

      <div className="px-5 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-stretch gap-3 rounded-xl bg-cop-panel/70 p-3">
            <div className="text-center">
              <p className="text-2xl leading-none font-bold tabular-nums">
                <EditableText
                  value={session.start}
                  placeholder="09:00"
                  onSave={(next) => save({ start_time: next })}
                />
              </p>
              <p className="mt-1 text-xs text-cop-muted tabular-nums">
                →{" "}
                <EditableText
                  value={session.end}
                  placeholder="10:00"
                  onSave={(next) => save({ end_time: next })}
                />
              </p>
            </div>
            <div className="w-px bg-cop-line/40" />
            <div className="min-w-0 flex-1 text-xs text-cop-muted">
              <p className="text-sm font-semibold text-cop-ink">
                <EditableCombo
                  value={e.block_id}
                  valueLabel={session.blockLabel}
                  options={blockOptions}
                  placeholder="Type or pick a block"
                  onCreate={(text) =>
                    createBlock(text, session.start, session.end)
                  }
                  onSave={(next) => save({ block_id: next })}
                >
                  {session.blockLabel}
                </EditableCombo>
              </p>
              <p className="mt-0.5">
                {formatDuration(durationMinutes(session))} session
              </p>
              {status === "upcoming" &&
                minutesToStart !== null &&
                minutesToStart <= 180 && (
                  <p className="mt-0.5 font-semibold text-cop-sand">
                    starts in {formatDuration(Math.max(minutesToStart, 0))}
                  </p>
                )}
            </div>
          </div>

          {/* The one thing a delegate standing in the hall needs: the room, in
              its own colour, with the zone that gets them to it. A rail down
              the left carries the same hue as the row they came from. */}
          <div
            className={`rounded-xl p-3 pl-4 ${
              room
                ? ""
                : venue
                  ? "bg-cop-panel/70"
                  : "border border-cop-sand/40 bg-cop-sand/10"
            }`}
            style={
              room
                ? {
                    backgroundColor: `${session.trackColor}2b`,
                    boxShadow: `inset 4px 0 0 ${session.trackColor}`,
                  }
                : undefined
            }
          >
            <p className="text-[10px] tracking-wide text-cop-muted uppercase">
              Room
            </p>
            {/* White, not the room's hue: the rail and the dot carry the
                colour, the name has to stay readable at a glance. */}
            <p
              className={`text-lg leading-snug font-bold ${
                room || venue ? "text-cop-ink" : "text-cop-sand"
              }`}
            >
              <EditableCombo
                value={e.venue_id}
                valueLabel={session.roomName}
                options={roomOptions}
                placeholder="Type or pick a room"
                onCreate={createRoom}
                onSave={(next) => save({ venue_id: next })}
              >
                {isMn ? (mn?.venue ?? session.roomName) : session.roomName}
              </EditableCombo>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {venue && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold text-cop-ink"
                  style={{
                    borderColor: `${venue.color}99`,
                    backgroundColor: `${venue.color}2b`,
                  }}
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: venue.color }}
                    aria-hidden
                  />
                  {isMn ? venue.nameMn : venue.name}
                </span>
              )}
              {room?.layout && (
                <span className="rounded-full border border-cop-line/60 px-2 py-0.5 text-[11px] font-semibold text-cop-ink/80">
                  {room.layout}
                </span>
              )}
              {room?.capacity ? (
                <span className="rounded-full border border-cop-line/60 px-2 py-0.5 text-[11px] font-semibold text-cop-ink/80 tabular-nums">
                  {room.capacity} seats
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Chip
            label="Format"
            hint="Panel, workshop, ceremony…"
            en={e.format}
            mn={mn?.format}
            isMn={isMn}
            open={isOpen("format")}
            flash={justOpened === "format"}
            saveEn={saveEn("format")}
            saveMn={saveMn("format")}
          />
          <Chip
            label="Audience"
            hint="Who this session is for"
            en={e.audience}
            mn={mn?.audience}
            isMn={isMn}
            open={isOpen("audience")}
            flash={justOpened === "audience"}
            saveEn={saveEn("audience")}
            saveMn={saveMn("audience")}
          />
          {e.lead && (
            <Chip
              label="Lead"
              en={
                e.lead.focal_point
                  ? `${e.lead.organization} · ${e.lead.focal_point}`
                  : e.lead.organization
              }
            />
          )}
          {e.has_concept_note && (
            <Chip
              label="Concept note"
              en={e.concept_note_status ?? "received"}
            />
          )}
          {e.draft_date && <Chip label="Draft date" en={e.draft_date} />}
        </div>

        {narrative.map((item) =>
          item.en || item.mn || isOpen(item.field) ? (
            <Section
              key={item.label}
              title={item.label}
              flash={justOpened === item.field}
            >
              <div className="text-sm leading-relaxed">
                {item.mnField ? (
                  <Bilingual
                    en={item.en}
                    mn={item.mn}
                    isMn={isMn}
                    multiline
                    placeholder={item.hint}
                    saveEn={saveEn(item.field)}
                    saveMn={saveMn(item.mnField)}
                  />
                ) : (
                  <EditableText
                    value={item.en}
                    placeholder={item.hint}
                    multiline
                    onSave={saveEn(item.field)}
                  />
                )}
              </div>
            </Section>
          ) : null,
        )}

        {(agenda.length > 0 || isOpen("agenda")) && (
          <Section title="Running order" flash={justOpened === "agenda"}>
            <ol className="space-y-2">
              {agenda.map((item, index) => {
                const patchItem = (patch: Record<string, unknown>) =>
                  save({
                    agenda: agenda.map((entry, i) =>
                      i === index ? { ...entry, ...patch } : entry,
                    ),
                  });
                const speaker = isMn
                  ? (item.speaker_mn ?? item.speaker)
                  : item.speaker;
                return (
                  <li key={index} className="flex gap-3">
                    <span className="w-16 shrink-0 pt-0.5 text-right text-xs text-cop-muted tabular-nums">
                      {item.start_time || enabled ? (
                        <>
                          <span className="block font-semibold text-cop-ink">
                            <EditableText
                              value={item.start_time}
                              placeholder="--:--"
                              onSave={(next) =>
                                patchItem({ start_time: next || null })
                              }
                            />
                          </span>
                          <span className="block">
                            <EditableText
                              value={item.end_time}
                              placeholder="--:--"
                              onSave={(next) =>
                                patchItem({ end_time: next || null })
                              }
                            />
                          </span>
                        </>
                      ) : (
                        <span className="block font-semibold text-cop-ink">
                          {item.duration_minutes
                            ? `${item.duration_minutes} min`
                            : "—"}
                        </span>
                      )}
                    </span>

                    <span className="min-w-0 flex-1 border-l border-cop-line/30 pl-3">
                      <span className="flex items-start gap-2">
                        <span className="min-w-0 flex-1 text-sm font-semibold">
                          <Bilingual
                            en={item.title}
                            mn={item.title_mn}
                            isMn={isMn}
                            placeholder="What happens in this slot"
                            saveEn={(next) => patchItem({ title: next })}
                            saveMn={(next) =>
                              patchItem({ title_mn: next || undefined })
                            }
                          />
                        </span>
                        <RemoveButton
                          label="Remove item"
                          onClick={() =>
                            save({ agenda: without(agenda, index) })
                          }
                        />
                      </span>

                      {(item.description || item.description_mn || enabled) && (
                        <span className="mt-0.5 block text-xs leading-relaxed text-cop-muted">
                          <Bilingual
                            en={item.description}
                            mn={item.description_mn}
                            isMn={isMn}
                            multiline
                            placeholder="Description (optional)"
                            saveEn={(next) =>
                              patchItem({ description: next || undefined })
                            }
                            saveMn={(next) =>
                              patchItem({ description_mn: next || undefined })
                            }
                          />
                        </span>
                      )}

                      {(speaker || enabled) && (
                        <span className="mt-0.5 block text-xs text-cop-cyan-soft/80">
                          <Bilingual
                            en={item.speaker}
                            mn={item.speaker_mn}
                            isMn={isMn}
                            placeholder="Who speaks (optional)"
                            saveEn={(next) =>
                              patchItem({ speaker: next || undefined })
                            }
                            saveMn={(next) =>
                              patchItem({ speaker_mn: next || undefined })
                            }
                          />
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}

              {enabled && (
                <li className="flex gap-3">
                  <span className="w-16 shrink-0" />
                  <span className="min-w-0 flex-1 border-l border-cop-line/30 pl-3 text-sm">
                    <EditableText
                      value=""
                      placeholder="+ Add an item to the running order"
                      onSave={(next) => {
                        if (!next) return;
                        save({
                          agenda: [
                            ...agenda,
                            { order: agenda.length + 1, title: next },
                          ],
                        });
                      }}
                    />
                  </span>
                </li>
              )}
            </ol>
          </Section>
        )}

        {e.co_chairs && e.co_chairs.length > 0 && (
          <Section title="Co-chairs">
            <ul className="space-y-1.5">
              {e.co_chairs.map((chair, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">
                      <EditableText
                        value={chair.name ?? chair.country ?? "To be confirmed"}
                        placeholder="Name"
                        onSave={(next) =>
                          save({
                            co_chairs: e.co_chairs?.map((entry, index) =>
                              index === i
                                ? { ...entry, name: next || null }
                                : entry,
                            ),
                          })
                        }
                      />
                    </span>
                    <span className="text-cop-muted">
                      {[chair.title, chair.name ? chair.country : null]
                        .filter(Boolean)
                        .map((part) => ` · ${part}`)
                        .join("")}
                      {chair.status && chair.status !== "listed"
                        ? ` (${chair.status})`
                        : ""}
                    </span>
                  </span>
                  <RemoveButton
                    label="Remove co-chair"
                    onClick={() =>
                      save({ co_chairs: without(e.co_chairs ?? [], i) })
                    }
                  />
                </li>
              ))}
            </ul>
            {e.co_chair_note && (
              <p className="mt-2 text-xs text-cop-muted">{e.co_chair_note}</p>
            )}
          </Section>
        )}

        {(speakers.length > 0 || isOpen("speakers")) && (
          <Section
            title={`Speakers (${speakers.length})`}
            flash={justOpened === "speakers"}
          >
            <ul className="grid gap-2 sm:grid-cols-2">
              {speakers.map((speaker, index) => (
                <SpeakerCard
                  key={speaker.id}
                  speaker={speaker}
                  lang={lang}
                  onPatch={(patch) =>
                    save({
                      speakers: speakers.map((entry, i) =>
                        i === index ? { ...entry, ...patch } : entry,
                      ),
                    })
                  }
                  onRemove={() =>
                    save({ speakers: speakers.filter((_, i) => i !== index) })
                  }
                />
              ))}
              {enabled && (
                <li className="flex items-center rounded-xl border border-dashed border-cop-line/40 p-3 text-sm">
                  <EditableText
                    value=""
                    placeholder="+ Add a speaker by name"
                    onSave={(next) => {
                      if (!next) return;
                      save({
                        speakers: [
                          ...speakers,
                          {
                            id: `speaker-${Date.now().toString(36)}`,
                            name: next,
                            status: "listed",
                            source: "admin",
                          },
                        ],
                      });
                    }}
                  />
                </li>
              )}
            </ul>
          </Section>
        )}

        {e.key_statistics && e.key_statistics.length > 0 && (
          <Section title="Key figures">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {e.key_statistics.map((stat, i) => (
                <div key={i} className="rounded-lg bg-cop-panel/60 p-3">
                  <p className="text-lg font-bold text-cop-cyan-soft">
                    <EditableText
                      value={stat.value}
                      placeholder="Value"
                      onSave={(next) =>
                        save({
                          key_statistics: e.key_statistics?.map(
                            (entry, index) =>
                              index === i ? { ...entry, value: next } : entry,
                          ),
                        })
                      }
                    />
                  </p>
                  <p className="text-xs text-cop-muted">
                    <EditableText
                      value={stat.label}
                      placeholder="Label"
                      onSave={(next) =>
                        save({
                          key_statistics: e.key_statistics?.map(
                            (entry, index) =>
                              index === i ? { ...entry, label: next } : entry,
                          ),
                        })
                      }
                    />
                  </p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {titledSections.map((section) =>
          section.items && section.items.length > 0 ? (
            <Section key={section.label} title={section.label}>
              <TitledPoints
                items={section.items}
                isMn={isMn}
                onSave={(next) => save({ [section.field]: next })}
              />
            </Section>
          ) : null,
        )}

        {bulletSections.map((section) => {
          const shown = shownItems(section) ?? [];
          const hasContent =
            (section.items?.length ?? 0) > 0 ||
            (section.mnItems?.length ?? 0) > 0;
          if (!hasContent && !isOpen(section.field)) return null;
          return (
            <Section
              key={section.label}
              title={section.label}
              flash={justOpened === section.field}
            >
              {enabled ? (
                <>
                  <div className="flex items-start gap-1.5">
                    <LangTag code="EN" />
                    <div className="min-w-0 flex-1">
                      <Bullets
                        items={section.items ?? []}
                        addLabel={section.label.toLowerCase()}
                        onSave={saveEnList(section.field)}
                      />
                    </div>
                  </div>
                  {section.mnField && hasContent && (
                    <div className="mt-2 flex items-start gap-1.5 text-cop-muted">
                      <LangTag code="MN" />
                      <div className="min-w-0 flex-1">
                        <Bullets
                          items={section.mnItems ?? []}
                          addLabel="Mongolian item"
                          onSave={saveMnList(section.mnField)}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Bullets
                  items={shown}
                  addLabel={section.label.toLowerCase()}
                  onSave={saveEnList(section.field)}
                />
              )}
            </Section>
          );
        })}

        {e.supporting && e.supporting.length > 0 && (
          <Section title="Supporting">
            <ul className="space-y-1 text-sm">
              {e.supporting.map((item, i) => (
                <li key={i}>
                  {item.organization}
                  {item.focal_point && (
                    <span className="text-cop-muted">
                      {" "}
                      · {item.focal_point}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {e.contacts && e.contacts.length > 0 && (
          <Section title="Contacts">
            <ul className="space-y-1 text-sm">
              {e.contacts.map((contact, i) => (
                <li key={i}>
                  <span className="font-semibold">{contact.name}</span>
                  <span className="text-cop-muted">
                    {" "}
                    · {contact.organization}
                  </span>
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="ml-1 text-cop-cyan hover:underline"
                    >
                      {contact.email}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {missing.length > 0 && (
          <div className="mt-6 border-t border-cop-line/20 pt-4">
            <p className="text-[11px] font-semibold tracking-wide text-cop-muted uppercase">
              Add to this session
            </p>
            <p className="mt-1 text-xs text-cop-muted/80">
              Only the parts you fill in are shown — nothing is saved until you
              type.
            </p>
            {addGroups.map((group) => (
              <div key={group} className="mt-3">
                <p className="text-[10px] tracking-wide text-cop-muted/70 uppercase">
                  {group}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {missing
                    .filter((item) => item.group === group)
                    .map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => reveal(item.key)}
                        className="rounded-full border border-cop-line/40 px-2.5 py-1 text-[11px] font-semibold text-cop-muted transition-colors hover:border-cop-cyan/60 hover:text-cop-cyan"
                      >
                        + {item.label}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
