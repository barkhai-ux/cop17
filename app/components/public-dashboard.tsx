"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Dashboard } from "./dashboard";
import type { Section } from "./site-nav";

export function PublicDashboard({
  initialSection,
}: {
  /** `/news` opens the same dashboard with the newsroom showing. */
  initialSection?: Section;
}) {
  const data = useQuery(api.public.getProgram);

  if (!data) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center">
        <p className="text-sm text-cop-muted">Loading the programme…</p>
      </div>
    );
  }

  return <Dashboard data={data} initialSection={initialSection} />;
}
