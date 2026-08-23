import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/react";
import { useApi } from "./api";
import type { AppUser } from "./roles";

/**
 * Loads the signed-in user's MongoDB record from GET /api/me. Clerk's
 * webhook creates that record moments after sign-up, so when a fresh
 * account is detected we poll briefly before giving up.
 */
export type AppUserStatus = "loading" | "ready" | "missing";

type AppUserState = {
  user: AppUser | null;
  status: AppUserStatus;
  refresh: () => Promise<void>;
};

const AppUserContext = createContext<AppUserState>({
  user: null,
  status: "loading",
  refresh: async () => {},
});

const MAX_PROVISION_ATTEMPTS = 10;
const PROVISION_RETRY_MS = 2500;

export function AppUserProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const api = useApi();
  const [user, setUser] = useState<AppUser | null>(null);
  const [status, setStatus] = useState<AppUserStatus>("loading");
  const activeRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: AppUser | null }>("/me");
      if (data.user) {
        setUser(data.user);
        setStatus("ready");
      }
    } catch {
      // Ignore — the caller decides how to surface this.
    }
  }, [api]);

  useEffect(() => {
    activeRef.current = true;

    if (!isLoaded) return;
    if (!isSignedIn) {
      setUser(null);
      setStatus("ready");
      return;
    }

    let cancelled = false;
    setStatus("loading");

    const load = async (attempt: number) => {
      if (cancelled) return;
      try {
        const data = await api<{ user: AppUser | null }>("/me");
        if (cancelled) return;
        if (data.user) {
          setUser(data.user);
          setStatus("ready");
          return;
        }
        if (attempt >= MAX_PROVISION_ATTEMPTS) {
          setStatus("missing");
          return;
        }
        window.setTimeout(() => load(attempt + 1), PROVISION_RETRY_MS);
      } catch {
        if (cancelled) return;
        if (attempt >= MAX_PROVISION_ATTEMPTS) {
          setStatus("missing");
          return;
        }
        window.setTimeout(() => load(attempt + 1), PROVISION_RETRY_MS);
      }
    };

    void load(1);
    return () => {
      cancelled = true;
      activeRef.current = false;
    };
  }, [isLoaded, isSignedIn, api]);

  return (
    <AppUserContext.Provider value={{ user, status, refresh }}>{children}</AppUserContext.Provider>
  );
}

export function useAppUser() {
  return useContext(AppUserContext);
}
