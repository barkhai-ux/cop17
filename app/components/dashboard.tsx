"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useNow } from "@/lib/use-now";
import {
  buildSessions,
  dashboardSettingsOf,
  metaOf,
  speakerName,
  type Language,
  type ProgramData,
} from "@/lib/program";
import { AgendaList } from "./agenda-list";
import { SessionBody } from "./session-body";
import { useEdit } from "./edit-context";
import { EditableText } from "./editable";

/**
 * The programme dashboard. The same component serves the public site and the
 * admin route; under /admin an `EditProvider` turns every string on screen
 * into an editable one.
 */
export function Dashboard({ data }: { data: ProgramData }) {
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [pickedLang, setPickedLang] = useState<Language | null>(null);
  /** Site-map marker number of the zone being shown, or null for all of them. */
  const [zone, setZone] = useState<number | null>(null);
  const now = useNow();
  const { enabled, patchEvent, patchSetting, createEvent, deleteEvent } =
    useEdit();

  const settings = dashboardSettingsOf(data);
  const meta = metaOf(data);
  const lang: Language = pickedLang ?? settings.defaultLanguage;

  const sessions = useMemo(() => buildSessions(data, lang), [data, lang]);

  /** The parts of the venue sessions happen in, with how busy each one is. */
  const zones = useMemo(() => {
    const counts = new Map<number, number>();
    for (const session of sessions) {
      if (!session.venue) continue;
      counts.set(
        session.venue.number,
        (counts.get(session.venue.number) ?? 0) + 1,
      );
    }
    return data.venues
      .filter((venue) => counts.has(venue.number))
      .map((venue) => ({ venue, count: counts.get(venue.number) ?? 0 }));
  }, [sessions, data.venues]);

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

  // Fall back to the first visible session so the detail pane is never blank.
  const selected = visible.find((s) => s.id === pickedId) ?? visible[0] ?? null;

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-cop-line/30 bg-cop-deep/95 backdrop-blur">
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

            <label className="relative">
              <span className="sr-only">Search the programme</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={settings.searchPlaceholder}
                className="w-56 rounded-full border border-cop-line/40 bg-cop-base px-4 py-2 text-sm placeholder:text-cop-muted/70 focus:border-cop-cyan focus:outline-none md:w-72"
              />
            </label>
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

      {/* Zone filters sit below the header, so the sticky bar stays one row tall. */}
      <nav
        aria-label="Zones"
        className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center gap-1.5 px-4 pt-4 lg:px-6"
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

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 lg:px-6">
        <div className="flex flex-col gap-5 lg:flex-row">
          {/* The list scrolls inside its own box at every width — 61 sessions
              would otherwise run far past the session detail beside it. */}
          <section className="h-[70vh] lg:sticky lg:top-[5rem] lg:h-[calc(100vh-6.75rem)] lg:w-[420px] lg:shrink-0">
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
                        if (id) setPickedId(null);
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
                  onSelectSession={setPickedId}
                  groupByBlock={!query}
                />
              </div>
            </div>
          </section>

          <section className="min-w-0 flex-1">
            {selected ? (
              <div className="overflow-hidden rounded-2xl border border-cop-line/30 bg-cop-base/60">
                {enabled && (
                  <div className="flex items-center gap-2 border-b border-cop-line/30 bg-cop-panel/40 px-4 py-1.5 text-xs">
                    <span className="text-cop-muted">
                      {selected.event.published
                        ? "Live on the public site"
                        : "Draft — hidden from the public site"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchEvent(selected.event._id, {
                          published: !selected.event.published,
                        })
                      }
                      className="ml-auto font-semibold text-cop-cyan hover:underline"
                    >
                      {selected.event.published ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        deleteEvent(selected.event._id, selected.title)
                      }
                      className="font-semibold text-[#e08a80] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                )}
                <SessionBody
                  session={selected}
                  lang={lang}
                  now={now}
                  data={data}
                />
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-cop-line/30 bg-cop-base/60 text-sm text-cop-muted">
                No session matches the current filters.
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
