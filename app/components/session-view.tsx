"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { buildSessions, dashboardSettingsOf, type Language } from "@/lib/program";
import { useNow } from "@/lib/use-now";
import { SessionBody } from "./session-body";

/** The standalone page for one session, linked from the programme list. */
export function SessionView({ id }: { id: string }) {
  const params = useSearchParams();
  const data = useQuery(api.public.getProgram);
  const now = useNow();

  const lang: Language = params.get("lang") === "mn" ? "mn" : "en";
  const suffix = lang === "mn" ? "?lang=mn" : "";

  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <p className="text-sm text-cop-muted">Loading the session…</p>
      </div>
    );
  }

  const session = buildSessions(data, lang).find((s) => s.id === id);
  if (!session) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24">
        <p className="text-sm font-semibold">This session is no longer listed</p>
        <Link href="/" className="text-sm text-cop-cyan hover:underline">
          Back to the programme
        </Link>
      </div>
    );
  }

  const footerNote = dashboardSettingsOf(data).footerNote;

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-cop-line/30 bg-cop-deep/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3 lg:px-6">
          <Link
            href={`/${suffix}`}
            className="flex items-center gap-2 text-sm font-semibold text-cop-cyan transition-colors hover:text-cop-cyan-soft"
          >
            <span aria-hidden>←</span> Programme
          </Link>
          <p className="ml-auto text-sm font-bold tabular-nums">
            {now
              ? now.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "--:--"}
          </p>
          <div
            className="flex items-center gap-1 rounded-full border border-cop-line/40 p-1"
            role="group"
            aria-label="Language"
          >
            {(["en", "mn"] as Language[]).map((code) => (
              <Link
                key={code}
                href={`/session/${session.id}${code === "mn" ? "?lang=mn" : ""}`}
                aria-current={lang === code}
                className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase transition-colors ${
                  lang === code
                    ? "bg-cop-cyan text-cop-deep"
                    : "text-cop-muted hover:text-cop-ink"
                }`}
              >
                {code}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 lg:px-6">
        <div className="overflow-hidden rounded-2xl border border-cop-line/30 bg-cop-base/60">
          <SessionBody session={session} lang={lang} now={now} data={data} />
        </div>
      </main>

      <footer className="mt-auto">
        <div className="bg-cop-band/95 px-4 py-4 text-cop-deep lg:px-6">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
            <p className="text-sm font-bold">{footerNote}</p>
            <Link
              href={`/${suffix}`}
              className="text-xs font-bold underline-offset-2 hover:underline"
            >
              Back to the programme
            </Link>
          </div>
        </div>
        <div className="cop-wave h-4" aria-hidden />
      </footer>
    </div>
  );
}
