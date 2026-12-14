import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { meQueryKey } from "@/api/me";
import type { Me } from "@/api/types";

/**
 * Development only (/_shell): fills the /api/me cache with a fake admin so the
 * app shell can be reviewed without signing in. API calls still need a session.
 */
export default function DevShell() {
  const queryClient = useQueryClient();
  useState(() => {
    const me: Me = { userId: "dev", email: "ama.mensah@example.com", groups: ["admin"], isAdmin: true };
    queryClient.setQueryData(meQueryKey, me);
  });
  return <Outlet />;
}
