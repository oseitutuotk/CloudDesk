import { getCurrentUser, signOut as amplifySignOut } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { setApiHandlers } from "@/api/apiClient";

type AuthStatus = "loading" | "signedIn" | "signedOut";

interface AuthContextValue {
  status: AuthStatus;
  /** Re-reads the session from Amplify. Call after any successful sign-in step. */
  refresh: () => Promise<void>;
  /** expired: true keeps the current URL so the user returns to it after signing in. */
  signOut: (options?: { expired?: boolean }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Tracks whether someone is signed in. Must sit inside the router (it
 * navigates) and the QueryClientProvider (it clears cached data on sign-out).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signingOut = useRef(false);

  const refresh = useCallback(async () => {
    try {
      await getCurrentUser();
      setStatus("signedIn");
    } catch {
      setStatus("signedOut");
    }
  }, []);

  const signOut = useCallback(
    async ({ expired = false }: { expired?: boolean } = {}) => {
      // Several requests can fail with 401 at once; handle only the first.
      if (signingOut.current) return;
      signingOut.current = true;
      try {
        await amplifySignOut().catch(() => undefined);
        queryClient.clear();
        // React batches these updates into one render. When the session expired
        // we stay put: RequireAuth sees signedOut and redirects to /login,
        // remembering this page so the user comes back to it.
        setStatus("signedOut");
        if (expired) {
          toast.error("Your session expired", { id: "session-expired", description: "Sign in again to continue." });
        } else {
          navigate("/login", { replace: true });
        }
      } finally {
        signingOut.current = false;
      }
    },
    [navigate, queryClient],
  );

  useEffect(() => {
    void refresh();
    // Hub is Amplify's event bus. It reports sign-ins from any screen and
    // refresh-token failures (the session can no longer be renewed).
    return Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedIn") void refresh();
      if (payload.event === "tokenRefresh_failure") void signOut({ expired: true });
    });
  }, [refresh, signOut]);

  useEffect(() => {
    setApiHandlers({
      onUnauthorized: () => void signOut({ expired: true }),
      onForbidden: () => navigate("/tickets", { replace: true }),
    });
  }, [navigate, signOut]);

  const value = useMemo(() => ({ status, refresh, signOut }), [status, refresh, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
