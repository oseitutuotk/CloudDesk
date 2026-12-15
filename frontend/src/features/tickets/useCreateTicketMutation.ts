import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTicket, ticketKeys } from "@/api/tickets";
import type { CreateTicketRequest, Ticket } from "@/api/types";

export function useCreateTicketMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTicketRequest) => createTicket(body),
    onSuccess: (created) => {
      // Show the new ticket immediately, then let the server confirm the list.
      queryClient.setQueryData<Ticket[]>(ticketKeys.mine(), (old) =>
        old ? [created, ...old.filter((t) => t.id !== created.id)] : [created],
      );
      queryClient.setQueryData(ticketKeys.mineDetail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}
