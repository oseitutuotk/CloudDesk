import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { meQueryKey } from "@/api/me";
import { ticketKeys } from "@/api/tickets";
import type { Me } from "@/api/types";
import { demoTickets } from "./demoTickets";

/**
 * Development only (/_shell): fills the query cache with a fake admin and
 * sample tickets so screens can be reviewed without signing in.
 * /_shell?demo=empty shows the empty state.
 */
export default function DevShell() {
  const queryClient = useQueryClient();
  useState(() => {
    const me: Me = { userId: "dev", email: "ama.mensah@example.com", groups: ["admin"], isAdmin: true };
    queryClient.setQueryData(meQueryKey, me);
    const empty = new URLSearchParams(window.location.search).get("demo") === "empty";
    queryClient.setQueryData(ticketKeys.mine(), empty ? [] : demoTickets());
    // Never refetch here: there is no session, so a real request would 401.
    queryClient.setQueryDefaults(ticketKeys.mine(), { staleTime: Infinity });
  });
  return <Outlet />;
}
