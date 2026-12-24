import type { QueryClient } from "@tanstack/react-query";
import { ticketKeys } from "@/api/tickets";
import type { PagedResponse, Ticket } from "@/api/types";

/**
 * Apply a change to every cached copy of one ticket: admin pages, admin
 * detail, the user's own list and their detail view. Caches that don't hold
 * the ticket are left untouched.
 */
export function patchCachedTicket(queryClient: QueryClient, id: string, change: (t: Ticket) => Ticket) {
  queryClient.setQueriesData<PagedResponse<Ticket>>({ queryKey: ticketKeys.adminLists() }, (page) =>
    page ? { ...page, items: page.items.map((t) => (t.id === id ? change(t) : t)) } : page,
  );
  queryClient.setQueryData<Ticket>(ticketKeys.adminDetail(id), (t) => (t ? change(t) : t));
  queryClient.setQueryData<Ticket[]>(ticketKeys.mine(), (list) => list?.map((t) => (t.id === id ? change(t) : t)));
  queryClient.setQueryData<Ticket>(ticketKeys.mineDetail(id), (t) => (t ? change(t) : t));
}
