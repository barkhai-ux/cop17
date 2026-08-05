import type { Session } from "./program";

export type SessionStatus = "live" | "upcoming" | "done";

export function sessionStatus(session: Session, now: Date): SessionStatus {
  const t = now.getTime();
  if (t >= session.endAt.getTime()) return "done";
  if (t >= session.startAt.getTime()) return "live";
  return "upcoming";
}

export function durationMinutes(session: Session) {
  return Math.round(
    (session.endAt.getTime() - session.startAt.getTime()) / 60000,
  );
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function formatLongDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
