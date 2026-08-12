"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useNow } from "@/lib/use-now";
import {
  EMERGENCY_COUNTS,
  EMERGENCY_IMAGE,
  EMERGENCY_STORY,
  PAVILION_IMAGES,
  PROGRAMME_STORY,
  PROGRAMME_TITLE,
  TAG_COLOR,
  TAG_LABEL,
  entryStatus,
  formatDay,
  pick,
  programmeByDay,
  type NewsImage,
  type NewsLanguage,
  type ProgrammeEntry,
  type Story,
} from "@/lib/news";

const UI = {
  gallery: { mn: "Зургийн цомог", en: "Gallery" },
  live: { mn: "Явагдаж байна", en: "Live" },
  done: { mn: "Дууссан", en: "Ended" },
  close: { mn: "Хаах", en: "Close" },
  previous: { mn: "Өмнөх", en: "Previous" },
  next: { mn: "Дараах", en: "Next" },
  countName: { mn: "Нэгж", en: "Body" },
  countValue: { mn: "Тоо", en: "Count" },
  source: { mn: "Эх сурвалж", en: "Source" },
  sourceDoc: {
    mn: "Шадар сайдын оролцох хөтөлбөрийн албан бичиг",
    en: "Official programme document for the Deputy Prime Minister",
  },
  translated: {
    mn: "",
    en: "Translated from the Mongolian original — not a second official text.",
  },
} satisfies Record<string, { mn: string; en: string }>;

/* ------------------------------------------------------------------ *
 * The gallery. Thumbnails open one image at a time over the page; the
 * overlay is a plain element rather than a browser dialog, so nothing
 * about it can block the rest of the page.
 * ------------------------------------------------------------------ */

function Lightbox({
  images,
  index,
  lang,
  onMove,
  onClose,
}: {
  images: NewsImage[];
  index: number;
  lang: NewsLanguage;
  onMove: (next: number) => void;
  onClose: () => void;
}) {
  const image = images[index];

  const move = useCallback(
    (step: number) => onMove((index + step + images.length) % images.length),
    [index, images.length, onMove],
  );

  // Escape closes and the arrows walk the set, so the gallery can be worked
  // through without going back to the thumbnails between images.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={pick(UI.gallery, lang)}
      className="cop-pane-in fixed inset-0 z-50 flex flex-col bg-cop-deep/95 p-4 backdrop-blur-sm lg:p-8"
    >
      {/* The backdrop is a button of its own, so a click anywhere off the
          picture closes — without swallowing clicks meant for the controls. */}
      <button
        type="button"
        aria-label={pick(UI.close, lang)}
        onClick={onClose}
        className="absolute inset-0 cursor-zoom-out"
      />

      <div className="pointer-events-none relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3">
        <div className="pointer-events-auto flex items-center gap-2 self-end">
          <button
            type="button"
            onClick={() => move(-1)}
            className="rounded-full border border-cop-line/50 px-3 py-1 text-xs font-semibold text-cop-muted hover:border-cop-cyan/60 hover:text-cop-ink"
          >
            ← {pick(UI.previous, lang)}
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            className="rounded-full border border-cop-line/50 px-3 py-1 text-xs font-semibold text-cop-muted hover:border-cop-cyan/60 hover:text-cop-ink"
          >
            {pick(UI.next, lang)} →
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-cop-cyan px-3 py-1 text-xs font-bold text-cop-deep"
          >
            {pick(UI.close, lang)}
          </button>
        </div>

        <div className="pointer-events-auto relative min-h-0 flex-1">
          <Image
            src={image.src}
            alt={pick(image.caption, lang)}
            fill
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="rounded-xl object-contain"
            priority
          />
        </div>

        {/* The renders speak for themselves — only the position is printed.
            The description stays on the image as its alt text. */}
        <p className="pointer-events-auto text-center text-sm text-cop-muted tabular-nums">
          {index + 1}/{images.length}
        </p>
      </div>
    </div>
  );
}

/**
 * The pavilion renders, shown under the day they belong to rather than as a
 * story of their own — the programme line above them says when it opens.
 */
function Gallery({
  images,
  lang,
  onOpen,
}: {
  images: NewsImage[];
  lang: NewsLanguage;
  onOpen: (index: number) => void;
}) {
  return (
    <section className="flex flex-col gap-2 border-t border-cop-line/20 bg-cop-panel/20 p-4">
      <h4 className="text-[11px] font-semibold tracking-[0.18em] text-cop-cyan uppercase">
        {pick(UI.gallery, lang)}
      </h4>

      {/* All three at once, small: they are three angles on one room, so the
          set reads better side by side than one at a time. Each opens full
          size, where the rest of the set is a keypress away. */}
      <ul className="grid grid-cols-3 gap-3">
        {images.map((image, index) => (
          <li key={image.src}>
            <button
              type="button"
              onClick={() => onOpen(index)}
              aria-label={pick(image.caption, lang)}
              className="block w-full cursor-zoom-in overflow-hidden rounded-lg border border-cop-line/30 transition-colors hover:border-cop-cyan/60"
            >
              <Image
                src={image.src}
                alt={pick(image.caption, lang)}
                width={image.width}
                height={image.height}
                sizes="(max-width: 640px) 33vw, 340px"
                className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-[1.04]"
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * The delegation programme, day by day.
 * ------------------------------------------------------------------ */

function StatusPill({
  status,
  lang,
}: {
  status: "live" | "upcoming" | "done";
  lang: NewsLanguage;
}) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-cop-sand px-2 py-0.5 text-[11px] font-bold tracking-wide text-cop-deep uppercase">
        <span className="size-1.5 animate-pulse rounded-full bg-cop-deep" />
        {pick(UI.live, lang)}
      </span>
    );
  }
  if (status === "done") {
    return (
      <span className="rounded-full border border-cop-line/50 px-2 py-0.5 text-[11px] font-semibold text-cop-muted/70 uppercase">
        {pick(UI.done, lang)}
      </span>
    );
  }
  return null;
}

function EntryRow({
  entry,
  lang,
  now,
}: {
  entry: ProgrammeEntry;
  lang: NewsLanguage;
  now: Date | null;
}) {
  const status = now ? entryStatus(entry, now) : "upcoming";
  const color = TAG_COLOR[entry.tag];

  return (
    <li
      className={`flex gap-3 py-3 pr-4 pl-4 sm:gap-4 ${
        status === "done" ? "opacity-60" : ""
      }`}
    >
      <span className="w-14 shrink-0 pt-0.5 text-right sm:w-16">
        <span className="block text-sm font-bold tabular-nums">
          {entry.start}
        </span>
        <span className="block text-[11px] text-cop-muted tabular-nums">
          {entry.end}
        </span>
      </span>

      <span
        className="w-1 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden
      />

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold text-cop-ink"
            style={{ borderColor: `${color}99`, backgroundColor: `${color}2b` }}
          >
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden
            />
            {pick(TAG_LABEL[entry.tag], lang)}
          </span>
          <StatusPill status={status} lang={lang} />
        </span>
        <p className="mt-1.5 text-sm leading-snug">{pick(entry.text, lang)}</p>
      </span>
    </li>
  );
}

/* ------------------------------------------------------------------ *
 * Stories.
 * ------------------------------------------------------------------ */

function StoryHead({ story, lang }: { story: Story; lang: NewsLanguage }) {
  return (
    <header className="flex flex-col gap-2">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-cop-cyan uppercase">
        {pick(story.kicker, lang)}
      </p>
      <h2 className="text-2xl leading-tight font-bold text-balance lg:text-3xl">
        {pick(story.title, lang)}
      </h2>
      <p className="max-w-3xl text-base text-cop-muted">
        {pick(story.lead, lang)}
      </p>
    </header>
  );
}

/**
 * The newsroom, as it appears in the dashboard's own content column — the
 * header, language switch and section tabs above it belong to the shell,
 * so picking News swaps the programme out rather than leaving the page.
 */
export function NewsSection({ lang }: { lang: NewsLanguage }) {
  /** The set being shown full size and where in it, or null when none is. */
  const [lightbox, setLightbox] = useState<{
    images: NewsImage[];
    index: number;
  } | null>(null);
  const now = useNow();
  const days = programmeByDay();

  return (
    <div>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-8">
        {/* The delegation programme, as the document has it. */}
        <article className="flex flex-col gap-5 rounded-2xl border border-cop-line/30 bg-cop-base/60 p-4 lg:p-6">
          <StoryHead story={PROGRAMME_STORY} lang={lang} />

          <div className="flex max-w-3xl flex-col gap-3 text-sm leading-relaxed">
            {PROGRAMME_STORY.body.map((paragraph) => (
              <p key={paragraph.en}>{pick(paragraph, lang)}</p>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            {days.map((day) => {
              // The renders sit under the day the pavilion opens, so the line
              // that says when it opens and the picture of it stay together.
              const showsPavilion = day.entries.some(
                (entry) => entry.tag === "pavilion",
              );

              return (
                <section
                  key={day.date}
                  className="overflow-hidden rounded-xl border border-cop-line/30"
                >
                  <h3 className="flex items-center gap-3 border-b border-cop-line/20 bg-cop-panel/60 px-4 py-2">
                    <span className="text-xs font-bold tracking-wide text-cop-cyan-soft uppercase">
                      {formatDay(day.date, lang)}
                    </span>
                    <span className="ml-auto text-[11px] text-cop-muted tabular-nums">
                      {day.entries.length}
                    </span>
                  </h3>
                  <ol className="divide-y divide-cop-line/20">
                    {day.entries.map((entry) => (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        lang={lang}
                        now={now}
                      />
                    ))}
                  </ol>

                  {showsPavilion && (
                    <Gallery
                      images={PAVILION_IMAGES}
                      lang={lang}
                      onOpen={(index) =>
                        setLightbox({ images: PAVILION_IMAGES, index })
                      }
                    />
                  )}
                </section>
              );
            })}
          </div>

          <footer className="flex flex-col gap-1 border-t border-cop-line/20 pt-3 text-xs text-cop-muted">
            <p>
              <span className="font-semibold">{pick(UI.source, lang)}:</span>{" "}
              {pick(UI.sourceDoc, lang)} — {pick(PROGRAMME_TITLE, lang)}
            </p>
            {lang === "en" && <p>{UI.translated.en}</p>}
          </footer>
        </article>

        {/* The venue's own emergency plan — the drawing, and the counts that
            came with it. */}
        <article className="flex flex-col gap-5 rounded-2xl border border-cop-line/30 bg-cop-base/60 p-4 lg:p-6">
          <StoryHead story={EMERGENCY_STORY} lang={lang} />

          <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
            <button
              type="button"
              onClick={() =>
                setLightbox({ images: [EMERGENCY_IMAGE], index: 0 })
              }
              aria-label={pick(EMERGENCY_IMAGE.caption, lang)}
              // The drawing is dense; at this size it reads as a plan, and
              // the detail is one click away rather than lost.
              className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-cop-line/30 transition-colors hover:border-cop-cyan/60 lg:w-[460px] lg:shrink-0"
            >
              <Image
                src={EMERGENCY_IMAGE.src}
                alt={pick(EMERGENCY_IMAGE.caption, lang)}
                width={EMERGENCY_IMAGE.width}
                height={EMERGENCY_IMAGE.height}
                sizes="(max-width: 1024px) 100vw, 460px"
                className="w-full"
              />
            </button>

            <div className="min-w-0 flex-1 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cop-line/30 text-left text-[11px] tracking-[0.14em] text-cop-muted uppercase">
                    <th className="py-2 pr-4 font-semibold">
                      {pick(UI.countName, lang)}
                    </th>
                    <th className="w-16 py-2 text-right font-semibold">
                      {pick(UI.countValue, lang)}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cop-line/20">
                  {EMERGENCY_COUNTS.map((row) => (
                    <tr key={row.label.mn}>
                      <td className="py-2 pr-4">{pick(row.label, lang)}</td>
                      <td className="py-2 text-right font-bold tabular-nums">
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </article>
      </div>

      {lightbox && (
        <Lightbox
          images={lightbox.images}
          index={lightbox.index}
          lang={lang}
          onMove={(index) => setLightbox({ images: lightbox.images, index })}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
