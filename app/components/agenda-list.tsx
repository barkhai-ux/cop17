"use client";

import { useState } from "react";
import { sessionTitle, type Language, type Session } from "@/lib/program";
import {
  durationMinutes,
  formatDuration,
  sessionStatus,
  type SessionStatus,
} from "@/lib/schedule";

export function StatusPill({ status }: { status: SessionStatus }) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-cop-sand px-2 py-0.5 text-[11px] font-bold tracking-wide text-cop-deep uppercase">
        <span className="size-1.5 animate-pulse rounded-full bg-cop-deep" />
        Live
      </span>
    );
  }
  if (status === "done") {
    return (
      <span className="rounded-full border border-cop-line/50 px-2 py-0.5 text-[11px] font-semibold text-cop-muted/70 uppercase">
        Ended
      </span>
    );
  }
  return null;
}

function SessionRow({
  session,
  lang,
  now,
  isSelected,
  onSelect,
}: {
  session: Session;
  lang: Language;
  now: Date | null;
  isSelected: boolean;
  /** The row element travels with the id: it is what grows into the detail. */
  onSelect: (id: string, row: HTMLElement) => void;
}) {
  const venue = session.venue;
  const status = now ? sessionStatus(session, now) : "upcoming";
  const speakerCount = session.event.speakers.length;
  const title = sessionTitle(session, lang);

  return (
    <li>
      <button
        type="button"
        onClick={(event) => onSelect(session.id, event.currentTarget)}
        aria-expanded={isSelected}
        aria-controls="session-detail"
        // Side events are set in, so a slot reads as one main session with its
        // parallel events hanging off it rather than ten equal rows.
        className={`flex w-full gap-3 py-3 pr-4 text-left transition-colors sm:gap-4 ${
          session.isSideEvent
            ? "border-l-2 border-cop-line/30 pl-6"
            : "border-l-2 border-transparent pl-4"
        } ${isSelected ? "bg-cop-raised/50" : "hover:bg-cop-panel/50"} ${
          status === "done" ? "opacity-60" : ""
        }`}
      >
        <span className="w-14 shrink-0 pt-0.5 text-right sm:w-16">
          <span className="block text-sm font-bold tabular-nums">
            {session.start}
          </span>
          <span className="block text-[11px] text-cop-muted tabular-nums">
            {session.end}
          </span>
        </span>

        <span
          className="w-1 shrink-0 rounded-full"
          style={{ backgroundColor: session.trackColor }}
          aria-hidden
        />

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm leading-snug font-semibold">
              {title.text}
            </span>
            {!title.translated && (
              <span
                className="rounded border border-cop-line/50 px-1 text-[10px] font-semibold text-cop-muted"
                title="No official Mongolian wording in the source documents"
              >
                EN
              </span>
            )}
            <StatusPill status={status} />
            {session.event.published === false && (
              <span className="rounded border border-cop-sand/60 px-1 text-[10px] font-bold text-cop-sand uppercase">
                draft
              </span>
            )}
            {session.event.access && (
              <span className="rounded-full border border-[#b8564b] px-2 py-0.5 text-[10px] font-semibold text-[#e08a80] uppercase">
                closed
              </span>
            )}
          </span>

          {/* Where a session is beats every other line of meta here: nine of
              them run at once, so the room and its zone are chips, not the
              tail of a sentence in muted grey. */}
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-cop-muted">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold text-cop-ink"
              style={{
                borderColor: `${session.trackColor}99`,
                backgroundColor: `${session.trackColor}33`,
              }}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: session.trackColor }}
                aria-hidden
              />
              {session.roomName}
            </span>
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
                {venue.name}
              </span>
            )}
            <span className="px-0.5">
              {formatDuration(durationMinutes(session))}
            </span>
          </span>

          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-cop-muted/80">
            {speakerCount > 0 && (
              <span>
                {speakerCount} speaker{speakerCount === 1 ? "" : "s"}
              </span>
            )}
            {session.event.organizers?.length ? (
              <span className="truncate">
                {session.event.organizers.join(", ")}
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}

/** Turns to point down while its block is open. */
function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden
      className={`size-3 shrink-0 transition-transform duration-200 ${
        open ? "" : "-rotate-90"
      }`}
    >
      <path
        d="M2 4.5 6 8.5 10 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AgendaList({
  sessions,
  lang,
  now,
  selectedSessionId,
  onSelectSession,
  groupByBlock,
}: {
  sessions: Session[];
  lang: Language;
  now: Date | null;
  selectedSessionId: string | null;
  onSelectSession: (id: string, row: HTMLElement) => void;
  groupByBlock: boolean;
}) {
  /**
   * Blocks the reader folded away. Holding the closed ones — rather than the
   * open ones — means a block added later starts open, like every other.
   */
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());

  const toggleGroup = (key: string) =>
    setFolded((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
        <p className="text-sm font-semibold">No sessions match</p>
        <p className="max-w-xs text-xs text-cop-muted">
          Try a different search term.
        </p>
      </div>
    );
  }

  if (!groupByBlock) {
    return (
      <ol className="divide-y divide-cop-line/20">
        {sessions.map((session) => (
          <SessionRow
            key={session.id}
            session={session}
            lang={lang}
            now={now}
            isSelected={selectedSessionId === session.id}
            onSelect={onSelectSession}
          />
        ))}
      </ol>
    );
  }

  const groups: {
    id: string;
    label: string;
    /** A block of side events is set in with the rows it heads. */
    side: boolean;
    items: Session[];
  }[] = [];
  for (const session of sessions) {
    const last = groups.at(-1);
    if (last && last.id === session.blockId) {
      last.items.push(session);
      last.side &&= session.isSideEvent;
    } else
      groups.push({
        id: session.blockId,
        label: session.blockLabel,
        side: session.isSideEvent,
        items: [session],
      });
  }

  return (
    <div>
      {groups.map((group) => {
        const key = group.id + group.items[0].id;
        const open = !folded.has(key);
        const panelId = `block-${key}`;

        return (
          <section key={key}>
            <h3 className="sticky top-0 z-10 border-y border-cop-line/20 bg-cop-panel/80 backdrop-blur">
              <button
                type="button"
                onClick={() => toggleGroup(key)}
                aria-expanded={open}
                aria-controls={panelId}
                // Fixed side columns rather than `auto`, so the times and
                // counts line up down the list — each header is its own grid.
                className={`flex w-full items-center gap-3 py-1.5 pr-4 text-left text-cop-cyan-soft transition-colors hover:bg-cop-raised/40 ${
                  group.side
                    ? "border-l-2 border-cop-line/30 pl-6"
                    : "border-l-2 border-transparent pl-4"
                }`}
              >
                <Chevron open={open} />
                <span className="min-w-0 flex-1 text-xs font-bold tracking-wide uppercase">
                  {group.label}
                </span>
                <span className="w-[84px] shrink-0 text-right text-[11px] whitespace-nowrap text-cop-muted tabular-nums">
                  {group.items[0].start} – {group.items.at(-1)?.end}
                </span>
                <span className="w-4 shrink-0 text-right text-[11px] text-cop-muted tabular-nums">
                  {group.items.length}
                </span>
              </button>
            </h3>

            {/* 0fr → 1fr collapses the rows without anyone measuring them. */}
            <div
              id={panelId}
              className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              }`}
            >
              <ol
                className="min-h-0 divide-y divide-cop-line/20 overflow-hidden"
                // Folded rows stay out of the tab order while they shrink.
                inert={!open}
              >
                {group.items.map((session) => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    lang={lang}
                    now={now}
                    isSelected={selectedSessionId === session.id}
                    onSelect={onSelectSession}
                  />
                ))}
              </ol>
            </div>
          </section>
        );
      })}
    </div>
  );
}
