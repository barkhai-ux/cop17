"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 30_000;

let current = new Date();
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    current = new Date();
    timer = setInterval(() => {
      current = new Date();
      for (const l of listeners) l();
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => current;
/** The server has no wall clock the client can agree on, so it renders as "unknown". */
const getServerSnapshot = () => null;

/**
 * Current time, refreshed every 30 seconds. `null` on the server and during
 * hydration, which keeps the first client render identical to the server's.
 */
export function useNow(): Date | null {
  return useSyncExternalStore<Date | null>(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
}
