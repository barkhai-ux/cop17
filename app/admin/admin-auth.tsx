"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

const TOKEN_KEY = "cop17-admin-token";

/* The token lives in localStorage so a refresh keeps the session. Reading it
 * through an external store keeps the server render (no token) and the first
 * client render in agreement. */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readToken() {
  return window.localStorage.getItem(TOKEN_KEY);
}

function writeToken(token: string | null) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
  for (const listener of listeners) listener();
}

function useStoredToken() {
  return useSyncExternalStore(
    subscribe,
    readToken,
    () => null,
  );
}

type AdminAuth = {
  token: string;
  signOut: () => void;
};

const AdminAuthContext = createContext<AdminAuth | null>(null);

/** The signed-in admin token. Only valid inside the admin gate. */
export function useAdminAuth() {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error("useAdminAuth used outside the admin gate");
  return value;
}

function LoginForm() {
  const signIn = useMutation(api.auth.signIn);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await signIn({ password });
      if (result.token) {
        writeToken(result.token);
      } else {
        setError(result.error ?? "Sign-in failed");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-cop-line/30 bg-cop-base/60 p-6"
      >
        <h1 className="text-lg font-bold">COP17 admin</h1>
        <p className="mt-1 text-sm text-cop-muted">
          Sign in to edit the programme database.
        </p>

        <label className="mt-5 block">
          <span className="text-[11px] font-semibold tracking-wide text-cop-muted uppercase">
            Password
          </span>
          <input
            type="password"
            value={password}
            autoFocus
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-cop-line/40 bg-cop-deep px-3 py-2 text-sm focus:border-cop-cyan focus:outline-none"
          />
        </label>

        {error && (
          <p className="mt-3 rounded-lg border border-[#b8564b] bg-[#b8564b]/15 px-3 py-2 text-xs text-[#f0a99f]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || password.length === 0}
          className="mt-5 w-full rounded-full bg-cop-cyan px-4 py-2 text-sm font-bold text-cop-deep transition-opacity disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

/** Renders `children` only once a live admin session exists. */
export function AdminGate({ children }: { children: ReactNode }) {
  const token = useStoredToken();
  const signOutMutation = useMutation(api.auth.signOut);

  const valid = useQuery(api.auth.isSignedIn, token ? { token } : "skip");

  const signOut = useCallback(() => {
    const current = readToken();
    writeToken(null);
    if (current) void signOutMutation({ token: current });
  }, [signOutMutation]);

  if (token && valid === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-cop-muted">Checking your session…</p>
      </div>
    );
  }

  if (!token || !valid) return <LoginForm />;

  return (
    <AdminAuthContext.Provider value={{ token, signOut }}>
      {children}
    </AdminAuthContext.Provider>
  );
}
