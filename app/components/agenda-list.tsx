"use client";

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
  onSelect: (id: string) => void;
}) {
  const venue = session.venue;
  const status = now ? sessionStatus(session, now) : "upcoming";
  const speakerCount = session.event.speakers.length;
  const title = sessionTitle(session, lang);

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(session.id)}
        className={`flex w-full gap-3 px-4 py-3 text-left transition-colors sm:gap-4 ${
          isSelected ? "bg-cop-raised/50" : "hover:bg-cop-panel/50"
        } ${status === "done" ? "opacity-60" : ""}`}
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
          style={{ backgroundColor: session.color }}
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

          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-cop-muted">
            <span
              className="inline-flex items-center gap-1.5 font-semibold"
              style={{ color: venue?.color ?? "#9dc2cb" }}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: venue?.color ?? "#9dc2cb" }}
              />
              {session.roomName}
            </span>
            {venue && (
              <>
                <span aria-hidden>·</span>
                <span>{venue.name}</span>
              </>
            )}
            <span aria-hidden>·</span>
            <span>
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
  onSelectSession: (id: string) => void;
  groupByBlock: boolean;
}) {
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

  const groups: { id: string; label: string; items: Session[] }[] = [];
  for (const session of sessions) {
    const last = groups.at(-1);
    if (last && last.id === session.blockId) last.items.push(session);
    else
      groups.push({
        id: session.blockId,
        label: session.blockLabel,
        items: [session],
      });
  }

  return (
    <div>
      {groups.map((group) => (
        <section key={group.id + group.items[0].id}>
          <h3 className="sticky top-0 z-10 flex items-baseline gap-2 border-y border-cop-line/20 bg-cop-panel/80 px-4 py-1.5 backdrop-blur">
            <span className="text-xs font-bold tracking-wide text-cop-cyan-soft uppercase">
              {group.label}
            </span>
            <span className="text-[11px] text-cop-muted tabular-nums">
              {group.items[0].start} – {group.items.at(-1)?.end}
            </span>
          </h3>
          <ol className="divide-y divide-cop-line/20">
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
        </section>
      ))}
    </div>
  );
}
