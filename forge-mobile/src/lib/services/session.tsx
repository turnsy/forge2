import type { Me } from "@forge/core/api/contract";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { queryKeys } from "../query-keys";
import { useServices } from "./context";

export type Session =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "error"; error: unknown; retry: () => void }
  | { status: "signedIn"; me: Me };

const SessionContext = createContext<Session>({ status: "loading" });

export function SessionProvider({ children }: { children: ReactNode }) {
  const { api, auth } = useServices();
  const queryClient = useQueryClient();
  // undefined until the device's stored session has been read.
  const [userId, setUserId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const apply = (next: string | null) => {
      if (!active) return;
      setUserId((current) => {
        // Never show one account's data to the next.
        if (current !== undefined && current !== next) queryClient.clear();
        return next;
      });
    };
    const unsubscribe = auth.onChange(apply);
    auth.currentUserId().then(apply, () => apply(null));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [auth, queryClient]);

  const me = useQuery({
    queryKey: queryKeys.me(userId ?? ""),
    queryFn: () => api.me(),
    enabled: Boolean(userId),
  });

  return (
    <SessionContext.Provider value={resolveSession(userId, me)}>{children}</SessionContext.Provider>
  );
}

function resolveSession(
  userId: string | null | undefined,
  me: { data: Me | undefined; error: unknown; refetch: () => unknown },
): Session {
  if (userId === undefined) return { status: "loading" };
  if (userId === null) return { status: "signedOut" };
  if (me.data) return { status: "signedIn", me: me.data };
  if (me.error) return { status: "error", error: me.error, retry: () => void me.refetch() };
  return { status: "loading" };
}

export function useSession(): Session {
  return useContext(SessionContext);
}

/** The signed-in user, for screens that can only be reached with one. */
export function useMe(): Me {
  const session = useSession();
  if (session.status !== "signedIn") throw new Error("useMe needs a signed-in session");
  return session.me;
}
