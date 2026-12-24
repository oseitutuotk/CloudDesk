import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { closeMyTicket, ticketKeys } from "@/api/tickets";
import { apiErrorMessage } from "@/lib/errors";
import { withStatusLabels } from "./statusConfig";
import { patchCachedTicket } from "./ticketCache";

/**
 * The creator closes their own ticket. Not optimistic: the confirmation
 * dialog's button shows a spinner until the server answers.
 */
export function useCloseTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => closeMyTicket(id),
    onSuccess: (closed) => {
      patchCachedTicket(queryClient, closed.id, () => closed);
      toast.success("Ticket closed");
      void queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
    onError: (error) => {
      // 409 (e.g. an agent started work meanwhile): show why; the refetch shows the new status.
      toast.error("Couldn't close the ticket", { description: withStatusLabels(apiErrorMessage(error)) });
      void queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}
