import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getAdminTicket, getMyTicket, ticketKeys } from "@/api/tickets";
import type { PagedResponse, Ticket } from "@/api/types";

export type DetailMode = "user" | "admin";

/** The list already has this ticket's data, so the panel can render instantly while it refreshes. */
function findInLists(queryClient: QueryClient, id: string, mode: DetailMode): Ticket | undefined {
  if (mode === "user") {
    return queryClient.getQueryData<Ticket[]>(ticketKeys.mine())?.find((t) => t.id === id);
  }
  for (const [, page] of queryClient.getQueriesData<PagedResponse<Ticket>>({ queryKey: ticketKeys.adminLists() })) {
    const match = page?.items.find((t) => t.id === id);
    if (match) return match;
  }
  return undefined;
}

/**
 * /tickets/:id uses GET /api/tickets/{id} (owner only);
 * /admin/tickets/:id uses GET /api/admin/tickets/{id} (any ticket).
 */
export function useTicketDetail(id: string, mode: DetailMode) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: mode === "admin" ? ticketKeys.adminDetail(id) : ticketKeys.mineDetail(id),
    queryFn: ({ signal }) => (mode === "admin" ? getAdminTicket(id, signal) : getMyTicket(id, signal)),
    placeholderData: () => findInLists(queryClient, id, mode),
  });
}
