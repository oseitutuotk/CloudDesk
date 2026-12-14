import { Navigate, Outlet, useLocation, type Location } from "react-router-dom";
import { useAuth } from "./AuthProvider";

export interface ReturnState {
  from?: Location;
  email?: string;
}

/** Where to go after signing in: the page that sent us to /login, else My tickets. */
export function returnPath(state: unknown): string {
  const from = (state as ReturnState | null)?.from;
  if (!from || from.pathname.startsWith("/login")) return "/tickets";
  return `${from.pathname}${from.search}${from.hash}`;
}

/** Protected routes: redirect signed-out visitors to /login, remembering where they were going. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <div className="min-h-dvh bg-canvas" />;
  if (status === "signedOut") return <Navigate to="/login" replace state={{ from: location } satisfies ReturnState} />;
  return <Outlet />;
}

/** Auth screens: signed-in visitors skip straight to where they were heading. */
export function PublicOnly() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <div className="min-h-dvh bg-canvas" />;
  if (status === "signedIn") return <Navigate to={returnPath(location.state)} replace />;
  return <Outlet />;
}
