"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Dashboard } from "./dashboard";

export function PublicDashboard() {
  const data = useQuery(api.public.getProgram);

  if (!data) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center">
        <p className="text-sm text-cop-muted">Loading the programme…</p>
      </div>
    );
  }

  return <Dashboard data={data} />;
}
