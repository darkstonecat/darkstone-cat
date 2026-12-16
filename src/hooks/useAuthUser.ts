"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { toRole, type Role } from "@/lib/auth/roles";

type AuthState = {
  user: User | null;
  /** Unknown values from the database are null. Display only: the server enforces access. */
  role: Role | null;
  loading: boolean;
};

type SessionCookie = {
  /** An auth cookie exists (single or chunked), whether or not it could be decoded. */
  present: boolean;
  user: User | null;
};

const NO_COOKIE: SessionCookie = { present: false, user: null };

/**
 * Reads the Supabase session directly from browser cookies.
 * Instant, synchronous — bypasses Supabase's Navigator Lock and initializePromise.
 */
function readSessionCookie(): SessionCookie {
  if (typeof document === "undefined") return NO_COOKIE;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return NO_COOKIE;

  const projectRef = new URL(url).hostname.split(".")[0];
  const storageKey = `sb-${projectRef}-auth-token`;

  // Parse document.cookie into a map
  const cookies: Record<string, string> = {};
  for (const c of document.cookie.split(";")) {
    const eq = c.indexOf("=");
    if (eq < 0) continue;
    cookies[c.substring(0, eq).trim()] = c.substring(eq + 1);
  }

  // Single cookie or chunked (name.0, name.1, ...)
  let raw = cookies[storageKey] ?? "";
  if (!raw) {
    const chunks: string[] = [];
    for (let i = 0; ; i++) {
      const chunk = cookies[`${storageKey}.${i}`];
      if (chunk === undefined) break;
      chunks.push(chunk);
    }
    raw = chunks.join("");
  }
  if (!raw) return NO_COOKIE;

  try {
    let decoded = decodeURIComponent(raw);

    // @supabase/ssr encodes as "base64-" + base64url(JSON)
    if (decoded.startsWith("base64-")) {
      const b64 = decoded
        .substring(7)
        .replace(/-/g, "+")
        .replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      decoded = new TextDecoder().decode(bytes);
    }

    const session = JSON.parse(decoded);
    if (session?.user) return { present: true, user: session.user as User };
  } catch {
    // Cookie malformed or encoding changed — fall through
  }
  return { present: true, user: null };
}

/**
 * Session state for the NavBar, the home Hero and other client UI.
 *
 * A visitor without an auth cookie never loads the Supabase client: it is the
 * largest chunk of the public pages (~73 KB brotli with Realtime), and it is not
 * needed, because every sign-in and sign-out ends in a full page load (LoginForm,
 * the magic link route and the NavBar sign-out all navigate with
 * `window.location`), so a new session is always read from the cookie at mount.
 * With a cookie the client is imported and keeps the role and later auth events
 * in sync, as before.
 */
export function useAuthUser(): AuthState {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: null,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    // ── Instant path: read cookie directly (no locks, no network) ──
    // Microtask avoids synchronous setState-in-effect while still resolving
    // before the next browser paint.
    const cookie = readSessionCookie();
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setState({ user: cookie.user, role: null, loading: false });
      if (!cookie.present) return;

      const { createClient } = await import("@/lib/supabase/client");
      if (cancelled) return;
      const supabase = createClient();

      async function fetchRole(userId: string): Promise<Role | null> {
        try {
          const { data, error } = await supabase
            .from("members")
            .select("role")
            .eq("id", userId)
            .single();
          if (error) return null;
          return toRole(data?.role);
        } catch {
          return null;
        }
      }

      if (cookie.user) {
        const userId = cookie.user.id;
        void fetchRole(userId).then((role) => {
          if (!cancelled) {
            setState((prev) => (prev.user?.id === userId ? { ...prev, role } : prev));
          }
        });
      }

      // ── Reactive path: onAuthStateChange for refresh, sign-out in another tab ──
      // IMPORTANT: This callback must be synchronous (not async) to avoid a
      // deadlock with Supabase's Navigator Lock. _notifyAllSubscribers awaits
      // all async callbacks; if fetchRole (which needs getSession → lock) runs
      // inside an awaited callback while the lock is held by the triggering
      // operation (e.g. updateUser), it creates a circular wait.
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (cancelled) return;
        if (session?.user) {
          setState((prev) => ({
            user: session.user,
            role: prev.user?.id === session.user.id ? prev.role : null,
            loading: false,
          }));
          fetchRole(session.user.id).then((role) => {
            if (!cancelled) {
              setState({ user: session.user, role, loading: false });
            }
          });
        } else {
          setState({ user: null, role: null, loading: false });
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  return state;
}
