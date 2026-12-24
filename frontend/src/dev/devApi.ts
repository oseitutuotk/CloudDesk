import { ApiError, type RequestOptions } from "@/api/apiClient";
import type { PagedResponse, Ticket, TicketStatus } from "@/api/types";
import { adminDemoTickets, mockRequesterCanClose } from "./demoTickets";

/*
 * Development only: a stand-in for the backend so /_shell/admin can be
 * reviewed without signing in. The transition table below copies the
 * backend's TicketStatusRules for the fake data; the real app never does
 * this and always uses the API's allowedTransitions.
 */
const MOCK_RULES: Record<TicketStatus, TicketStatus[]> = {
  Open: ["InProgress", "Closed"],
  InProgress: ["Resolved", "Open"],
  Resolved: ["Closed", "InProgress"],
  Closed: [],
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const notFound = () => new ApiError({ status: 404, title: "Not Found", detail: "Ticket was not found" });

/** ?demo=conflict makes every status change fail with a 409, to see the revert. */
export function createDevApi({ conflict }: { conflict: boolean }) {
  const store = new Map<string, Ticket>();
  for (const t of adminDemoTickets()) store.set(t.id, { ...t, allowedTransitions: MOCK_RULES[t.status] });

  return async (path: string, { method = "GET", body, query }: RequestOptions): Promise<unknown> => {
    await wait(method === "PATCH" ? 700 : 300);

    if (path === "/api/admin/tickets") {
      const limit = Number(query?.limit ?? 20);
      const start = query?.nextToken ? Number(atob(String(query.nextToken))) : 0;
      const all = [...store.values()]
        .filter((t) => !query?.status || t.status === query.status)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      const end = start + limit;
      const page: PagedResponse<Ticket> = {
        items: all.slice(start, end),
        // Like DynamoDB, a full last page still returns a token, whose page is empty.
        nextToken: end <= all.length ? btoa(String(end)) : null,
      };
      return page;
    }

    const match = path.match(/^\/api\/admin\/tickets\/([^/]+)(\/status)?$/);
    if (match) {
      const ticket = store.get(decodeURIComponent(match[1]!));
      if (!ticket) throw notFound();
      if (!match[2]) return ticket;

      const status = (body as { status: TicketStatus }).status;
      if (conflict || !MOCK_RULES[ticket.status].includes(status)) {
        throw new ApiError({
          status: 409,
          title: "Invalid status transition",
          detail: `Ticket cannot move from ${ticket.status} to ${status}`,
        });
      }
      const now = new Date().toISOString();
      const updated: Ticket = {
        ...ticket,
        status,
        updatedAt: now,
        allowedTransitions: MOCK_RULES[status],
        requesterCanClose: mockRequesterCanClose(status),
        statusHistory: [
          ...ticket.statusHistory,
          { status, changedAt: now, changedBy: "dev", changedByEmail: "ama.mensah@example.com" },
        ],
      };
      store.set(updated.id, updated);
      return updated;
    }

    // The signed-in preview user's own tickets.
    const mine = () => [...store.values()].filter((t) => t.createdByEmail === "ama.mensah@example.com");
    if (path === "/api/tickets") return mine();

    const close = path.match(/^\/api\/tickets\/([^/]+)\/close$/);
    if (close && method === "POST") {
      const ticket = mine().find((t) => t.id === decodeURIComponent(close[1]!));
      if (!ticket) throw notFound();
      if (!mockRequesterCanClose(ticket.status)) {
        throw new ApiError({
          status: 409,
          title: "Invalid status transition",
          detail: `Ticket cannot be closed while it is ${ticket.status}`,
        });
      }
      const now = new Date().toISOString();
      const closed: Ticket = {
        ...ticket,
        status: "Closed",
        updatedAt: now,
        allowedTransitions: [],
        requesterCanClose: false,
        statusHistory: [
          ...ticket.statusHistory,
          { status: "Closed", changedAt: now, changedBy: "dev", changedByEmail: "ama.mensah@example.com" },
        ],
      };
      store.set(closed.id, closed);
      return closed;
    }
    const own = path.match(/^\/api\/tickets\/([^/]+)$/);
    if (own) {
      const ticket = mine().find((t) => t.id === decodeURIComponent(own[1]!));
      if (ticket) return ticket;
    }

    throw notFound();
  };
}
