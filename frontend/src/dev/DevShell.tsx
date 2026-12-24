import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { setDevApi } from "@/api/apiClient";
import { meQueryKey } from "@/api/me";
import { ticketKeys } from "@/api/tickets";
import type { Me } from "@/api/types";
import { demoTickets } from "./demoTickets";
import { createDevApi } from "./devApi";

/**
 * Development only (/_shell): fills the query cache with a fake admin and
 * sample tickets so screens can be reviewed without signing in.
 * /_shell?demo=empty shows the empty state; ?demo=create presses "C";
 * /_shell/<ticket id> opens the detail panel.
 * /_shell/admin is All tickets, served by a fake API (devApi.ts);
 * ?demo=conflict there makes status changes fail with a 409.
 */
let mountedShells = 0;

export default function DevShell() {
  const queryClient = useQueryClient();
  // Installed during the first render: child queries start fetching before this component's effects run.
  const [devApi] = useState(() => {
    const api = createDevApi({ conflict: new URLSearchParams(window.location.search).get("demo") === "conflict" });
    setDevApi(api);
    return api;
  });
  useEffect(() => {
    mountedShells += 1;
    setDevApi(devApi);
    return () => {
      mountedShells -= 1;
      // StrictMode unmounts and remounts at once, and children refetch before this
      // effect runs again; only uninstall once the preview has really gone.
      setTimeout(() => {
        if (mountedShells === 0) setDevApi(null);
      }, 0);
    };
  }, [devApi]);
  useState(() => {
    const me: Me = { userId: "dev", email: "ama.mensah@example.com", groups: ["admin"], isAdmin: true };
    queryClient.setQueryData(meQueryKey, me);
    const empty = new URLSearchParams(window.location.search).get("demo") === "empty";
    const tickets = empty ? [] : demoTickets();
    queryClient.setQueryData(ticketKeys.mine(), tickets);
    for (const t of tickets) queryClient.setQueryData(ticketKeys.mineDetail(t.id), t);
    // The fake API (devApi.ts) answers refetches; only the empty-state demo must not
    // refetch, or the fake API's tickets would replace the empty list.
    if (empty) queryClient.setQueryDefaults(ticketKeys.mine(), { staleTime: Infinity });
  });
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") !== "create") return;
    const timer = setTimeout(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "c" })), 300);
    return () => clearTimeout(timer);
  }, []);
  return <Outlet />;
}
