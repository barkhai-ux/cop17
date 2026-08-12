"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { useNow } from "@/lib/use-now";
import {
  buildSessions,
  dashboardSettingsOf,
  metaOf,
  speakerName,
  type Language,
  type ProgramData,
  type Session,
} from "@/lib/program";
import { AgendaList } from "./agenda-list";
import { SessionBody } from "./session-body";
import { SiteMap } from "./site-map";
import { useEdit } from "./edit-context";
import { EditableText } from "./editable";
import { NewsSection } from "./news-section";
import { SiteNav, type Section } from "./site-nav";

/**
 * The one name the row and the detail pane share while the browser animates
 * between them. Only ever on a single element per snapshot, or the browser
 * throws the whole transition away.
 */
const MORPH = "cop-session-morph";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<unknown> };
};

/**
 * The programme dashboard. The same component serves the public site and the
 * admin route; under /admin an `EditProvider` turns every string on screen
 * into an editable one.
 */
export function Dashboard({
  data,
  initialSection = "programme",
}: {
  data: ProgramData;
  /** Which section the page opened on — `/news` opens on the newsroom. */
  initialSection?: Section;
}) {
  const [section, setSection] = useState<Section>(initialSection);
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  /** The session on its way out, held until the closing animation ends. */
  const [closing, setClosing] = useState<Session | null>(null);
  /** True when the browser is morphing the row into the pane for us. */
  const [morphing, setMorphing] = useState(false);
  const paneRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  /**
   * How tall the sticky bar is. The agenda list hangs off it, and the bar's
   * own height moves — the section tabs, the zone filters and the wrapping
   * of the header all change it — so it is measured rather than guessed.
   */
  const [barHeight, setBarHeight] = useState<number | null>(null);
  /** The row currently holding the shared name, if any. */
  const namedRow = useRef<HTMLElement | null>(null);
  const [pickedLang, setPickedLang] = useState<Language | null>(null);
  /** Site-map marker number of the zone being shown, or null for all of them. */
  const [zone, setZone] = useState<number | null>(null);
  const now = useNow();
  const { enabled, patchEvent, patchSetting, createEvent, deleteEvent } =
    useEdit();

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const observer = new ResizeObserver(() =>
      setBarHeight(bar.getBoundingClientRect().height),
    );
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  const settings = dashboardSettingsOf(data);
  const meta = metaOf(data);
  const lang: Language = pickedLang ?? settings.defaultLanguage;

  const sessions = useMemo(() => buildSessions(data, lang), [data, lang]);

  /** How many sessions each site-map marker holds. */
  const venueCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const session of sessions) {
      if (!session.venue) continue;
      counts.set(
        session.venue.number,
        (counts.get(session.venue.number) ?? 0) + 1,
      );
    }
    return counts;
  }, [sessions]);

  /** The parts of the venue sessions happen in, with how busy each one is. */
  const zones = useMemo(
    () =>
      data.venues
        .filter((venue) => venueCounts.has(venue.number))
        .map((venue) => ({
          venue,
          count: venueCounts.get(venue.number) ?? 0,
        })),
    [venueCounts, data.venues],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((session) => {
      if (zone !== null && session.venue?.number !== zone) return false;
      if (!q) return true;
      const e = session.event;
      return [
        e.title,
        session.mn?.title ?? "",
        e.subtitle ?? "",
        e.theme,
        e.aim ?? "",
        e.description ?? "",
        session.roomName,
        session.blockLabel,
        ...(e.organizers ?? []),
        ...e.speakers.map(
          (s) => `${speakerName(s)} ${s.org ?? ""} ${s.title ?? ""}`,
        ),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [sessions, query, zone]);

  // Nothing is open until a session is picked, and picking the open one again
  // closes it. The session being closed is kept on screen for as long as its
  // closing animation runs.
  const selected = pickedId
    ? (visible.find((s) => s.id === pickedId) ?? null)
    : null;
  const shown = selected ?? closing;

  const open = (id: string) => {
    setMorphing(false);
    setClosing(null);
    setPickedId(id);
  };

  /**
   * `MORPH` may sit on one element per frame, so whoever takes it takes it
   * from whoever held it last — otherwise a second click during an animation
   * leaves two claimants and the browser drops the transition entirely.
   */
  const claim = (row: HTMLElement | null) => {
    if (namedRow.current && namedRow.current !== row) {
      namedRow.current.style.viewTransitionName = "";
    }
    namedRow.current = row;
    if (row) row.style.viewTransitionName = MORPH;
  };

  /** The animation is only offered where it works and where it is welcome. */
  const viewTransition = () => {
    const start = (document as ViewTransitionDocument).startViewTransition;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return !start || still ? null : start.bind(document);
  };

  /**
   * Opening a session lifts the row out of the list and grows it into the
   * detail pane; closing sinks the pane back into its row. The browser does
   * the work — it matches the two by name, one holding it in the frame before
   * the change and the other in the frame after.
   */
  const toggleSession = (id: string, row: HTMLElement) => {
    const start = viewTransition();

    if (id === pickedId) {
      if (!start) {
        setClosing(selected);
        setPickedId(null);
        return;
      }
      // The pane already carries the name; the row takes it over on the way in.
      const transition = start(() => {
        claim(row);
        flushSync(() => {
          setClosing(null);
          setPickedId(null);
        });
      });
      void transition.finished.then(() => {
        if (namedRow.current === row) claim(null);
      });
      return;
    }

    if (!start) {
      open(id);
      return;
    }

    claim(row);
    // The outgoing pane must give the name up before the frame is captured.
    if (paneRef.current) paneRef.current.style.viewTransitionName = "";

    start(() => {
      claim(null);
      flushSync(() => {
        setMorphing(true);
        setClosing(null);
        setPickedId(id);
      });
    });
  };

  return (
    <div
      className="flex min-h-full flex-col"
      // Measured on the client; until then the bar is assumed to be the
      // height it has with both rows showing.
      style={
        {
          "--cop-bar": barHeight != null ? `${barHeight}px` : "10.1875rem",
        } as React.CSSProperties
      }
    >
      {/* Header, section tabs and zone filters travel together: the filters
          are how you get back to the rest of the programme, so they stay
          reachable while a long session scrolls past. */}
      <div
        ref={barRef}
        className="sticky top-0 z-30 border-b border-cop-line/30 bg-cop-deep/95 backdrop-blur"
      >
        <header className="border-b border-cop-line/20">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 lg:px-6">
            <div className="flex items-center gap-3">
              <Image
                src="/cop17-logo-white.png"
                alt={`${meta.conference} ${meta.location}`}
                width={1256}
                height={443}
                priority
                className="h-11 w-auto"
              />
              <div className="leading-tight">
                <p className="text-[11px] font-semibold tracking-[0.18em] text-cop-cyan uppercase">
                  <EditableText
                    value={settings.headerKicker}
                    placeholder="Kicker"
                    onSave={(next) =>
                      patchSetting("dashboard", { headerKicker: next })
                    }
                  />
                </p>
                <h1 className="text-lg font-bold">
                  <EditableText
                    value={settings.headerTitle}
                    placeholder="Site title"
                    onSave={(next) =>
                      patchSetting("dashboard", { headerTitle: next })
                    }
                  />
                </h1>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-3">
              {settings.showLanguageSwitch && (
                <div
                  className="flex items-center gap-1 rounded-full border border-cop-line/40 p-1"
                  role="group"
                  aria-label="Language"
                >
                  {(["en", "mn"] as Language[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPickedLang(code)}
                      aria-pressed={lang === code}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase transition-colors ${
                        lang === code
                          ? "bg-cop-cyan text-cop-deep"
                          : "text-cop-muted hover:text-cop-ink"
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}

              {/* The search reads the programme only, so it leaves with it. */}
              {section === "programme" && (
                <label className="relative">
                  <span className="sr-only">Search the programme</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={settings.searchPlaceholder}
                    className="w-56 rounded-full border border-cop-line/40 bg-cop-base px-4 py-2 text-sm placeholder:text-cop-muted/70 focus:border-cop-cyan focus:outline-none md:w-72"
                  />
                </label>
              )}
              {settings.showClock && (
                <p className="hidden text-right text-sm leading-tight sm:block">
                  <span className="block font-bold tabular-nums">
                    {now
                      ? now.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "--:--"}
                  </span>
                  <span className="block text-[11px] text-cop-muted">
                    local time
                  </span>
                </p>
              )}
            </div>
          </div>
        </header>

        <SiteNav lang={lang} section={section} onSelect={setSection} />

        {/* The zone filters belong to the programme; the newsroom has no
            zones to filter, so they leave with it. */}
        <nav
          aria-label="Zones"
          className={`mx-auto w-full max-w-[1600px] flex-wrap items-center gap-1.5 px-4 py-3 lg:px-6 ${
            section === "programme" ? "flex" : "hidden"
          }`}
        >
          <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] text-cop-muted uppercase">
            Zones
          </span>

          <button
            type="button"
            onClick={() => setZone(null)}
            aria-pressed={zone === null}
            className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
              zone === null
                ? "border-cop-cyan bg-cop-cyan text-cop-deep"
                : "border-cop-line/40 text-cop-muted hover:border-cop-cyan/60 hover:text-cop-ink"
            }`}
          >
            All
            <span className="ml-1.5 tabular-nums opacity-70">
              {sessions.length}
            </span>
          </button>

          {zones.map(({ venue, count }) => {
            const active = zone === venue.number;
            return (
              <button
                key={venue.number}
                type="button"
                onClick={() => setZone(active ? null : venue.number)}
                aria-pressed={active}
                title={venue.rooms ?? venue.note ?? undefined}
                className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-cop-cyan bg-cop-cyan text-cop-deep"
                    : "border-cop-line/40 text-cop-muted hover:border-cop-cyan/60 hover:text-cop-ink"
                }`}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: venue.color }}
                  aria-hidden
                />
                {lang === "mn" ? venue.nameMn : (venue.mapLabel ?? venue.name)}
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 lg:px-6">
        {section === "news" && <NewsSection lang={lang} />}

        <div
          className={`flex-col gap-5 lg:flex-row ${
            section === "programme" ? "flex" : "hidden"
          }`}
        >
          {/* The list scrolls inside its own box at every width — 61 sessions
              would otherwise run far past the session detail beside it. It
              starts where the sticky bar ends and stops 2.5rem short of the
              viewport: this main's own padding. Any less and the page picks
              up a stray scrollbar of its own. */}
          <section className="h-[70vh] lg:sticky lg:top-[var(--cop-bar)] lg:h-[calc(100dvh-var(--cop-bar)-2.5rem)] lg:w-[420px] lg:shrink-0">
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-cop-line/30 bg-cop-base/60">
              <header className="border-b border-cop-line/30 px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-bold">Programme</h2>
                  <span className="text-xs text-cop-muted tabular-nums">
                    {visible.length} session{visible.length === 1 ? "" : "s"}
                  </span>
                  {enabled && (
                    <button
                      type="button"
                      onClick={async () => {
                        const id = await createEvent();
                        // Open the new draft, so it is not lost in 61 rows.
                        if (id) open(id);
                      }}
                      className="ml-auto rounded-full bg-cop-cyan px-3 py-1 text-xs font-bold text-cop-deep"
                    >
                      + Session
                    </button>
                  )}
                </div>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <AgendaList
                  sessions={visible}
                  lang={lang}
                  now={now}
                  selectedSessionId={selected?.id ?? null}
                  onSelectSession={toggleSession}
                  groupByBlock={!query}
                />
              </div>
            </div>
          </section>

          <section className="min-w-0 flex-1">
            {shown ? (
              <div
                id="session-detail"
                key={shown.id}
                ref={paneRef}
                onAnimationEnd={() => setClosing(null)}
                style={{ viewTransitionName: selected ? MORPH : undefined }}
                className={`overflow-hidden rounded-2xl border border-cop-line/30 bg-cop-base/60 ${
                  selected ? (morphing ? "" : "cop-pane-in") : "cop-pane-out"
                }`}
              >
                {enabled && (
                  <div className="flex items-center gap-2 border-b border-cop-line/30 bg-cop-panel/40 px-4 py-1.5 text-xs">
                    <span className="text-cop-muted">
                      {shown.event.published
                        ? "Live on the public site"
                        : "Draft — hidden from the public site"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchEvent(shown.event._id, {
                          published: !shown.event.published,
                        })
                      }
                      className="ml-auto font-semibold text-cop-cyan hover:underline"
                    >
                      {shown.event.published ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEvent(shown.event._id, shown.title)}
                      className="font-semibold text-[#e08a80] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                )}
                {/* Keyed so the detail pane forgets which empty fields were
                    opened for the previous session. */}
                <SessionBody
                  key={shown.id}
                  session={shown}
                  lang={lang}
                  now={now}
                  data={data}
                />
              </div>
            ) : (
              /* With no session open, the pane shows the venue instead: the
                 printed site map, wired to the same zone filter as the bar
                 above it. */
              <div className="flex flex-col gap-4">
                {visible.length === 0 && (
                  <p className="text-sm text-cop-muted">
                    No session matches the current filters.
                  </p>
                )}
                <SiteMap
                  venues={data.venues}
                  counts={venueCounts}
                  activeZone={zone}
                  onPick={setZone}
                  lang={lang}
                />
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
