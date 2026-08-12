"use client";

import type { Language } from "@/lib/program";

/** The two halves of the site, both served by the one dashboard shell. */
export type Section = "programme" | "news";

const ITEMS: { id: Section; label: Record<Language, string> }[] = [
  { id: "programme", label: { en: "Programme", mn: "Хөтөлбөр" } },
  { id: "news", label: { en: "News", mn: "Мэдээ" } },
];

/**
 * Section tabs, sitting between the masthead and whatever the section puts
 * below it. They swap the content column in place — the header, the search
 * and the language switch above them are the same in both sections, so
 * moving between them is not worth a page load.
 */
export function SiteNav({
  lang,
  section,
  onSelect,
}: {
  lang: Language;
  section: Section;
  onSelect: (next: Section) => void;
}) {
  return (
    <nav
      aria-label="Sections"
      className="border-b border-cop-line/20 bg-cop-panel/30"
    >
      <ul className="mx-auto flex w-full max-w-[1600px] items-center gap-1 px-4 lg:px-6">
        {ITEMS.map((item) => {
          const active = section === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={active ? "page" : undefined}
                // The open tab is marked by the line under it rather than a
                // filled pill: the zone filters below use fills, and two
                // filled rows in one bar read as one control.
                className={`-mb-px block border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-cop-cyan text-cop-ink"
                    : "border-transparent text-cop-muted hover:border-cop-line hover:text-cop-ink"
                }`}
              >
                {item.label[lang]}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
