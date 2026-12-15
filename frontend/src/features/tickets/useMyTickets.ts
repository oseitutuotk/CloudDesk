import { useQuery } from "@tanstack/react-query";
import { getMyTickets, ticketKeys } from "@/api/tickets";

export function useMyTickets() {
  return useQuery({
    queryKey: ticketKeys.mine(),
    queryFn: ({ signal }) => getMyTickets(signal),
  });
}
