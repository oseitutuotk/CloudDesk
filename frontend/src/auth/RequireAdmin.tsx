import { Navigate, Outlet } from "react-router-dom";
import { useMe } from "@/hooks/useMe";

/** Admin-only routes. Non-admins go to My tickets; the API's 403 remains the real guard. */
export function RequireAdmin() {
  const { data: me, isPending } = useMe();
  if (isPending) return null;
  if (!me?.isAdmin) return <Navigate to="/tickets" replace />;
  return <Outlet />;
}
