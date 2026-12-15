import { useMutation, useMutationState, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { isApiError } from "@/api/apiClient";
import { meQueryKey } from "@/api/me";
import { ticketKeys, updateTicketStatus } from "@/api/tickets";
import { TICKET_STATUSES, type Me, type PagedResponse, type Ticket, type TicketStatus } from "@/api/types";
import { statusConfig } from "@/features/tickets/statusConfig";
import { apiErrorMessage } from "@/lib/errors";

interface Variables {
  /** The ticket as it was when the change was asked for: used to undo it. */
  ticket: Ticket;
  status: TicketStatus;
}

const mutationKey = ["tickets", "updateStatus"] as const;

/** The backend's messages name enum values ("InProgress"); show the labels people see instead. */
function withStatusLabels(message: string) {
  return TICKET_STATUSES.reduce((text, s) => text.replace(new RegExp(`\\b${s}\\b`, "g"), statusConfig[s].label), message);
}

/** Apply a change to every cached copy of one ticket: admin pages, admin detail, and the admin's own list. */
function patchTicket(queryClient: QueryClient, id: string, change: (t: Ticket) => Ticket) {
  queryClient.setQueriesData<PagedResponse<Ticket>>({ queryKey: ticketKeys.adminLists() }, (page) =>
    page ? { ...page, items: page.items.map((t) => (t.id === id ? change(t) : t)) } : page,
  );
  queryClient.setQueryData<Ticket>(ticketKeys.adminDetail(id), (t) => (t ? change(t) : t));
  queryClient.setQueryData<Ticket[]>(ticketKeys.mine(), (list) => list?.map((t) => (t.id === id ? change(t) : t)));
  queryClient.setQueryData<Ticket>(ticketKeys.mineDetail(id), (t) => (t ? change(t) : t));
}

/**
 * Optimistic status change: the lozenge and list row update at once, the
 * server confirms, and a failure (such as a 409) puts the old status back.
 */
export function useUpdateStatus() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey,
    mutationFn: ({ ticket, status }: Variables) => updateTicketStatus(ticket.id, status),

    onMutate: async ({ ticket, status }) => {
      // A fetch already in flight would land after this and overwrite the optimistic status.
      await queryClient.cancelQueries({ queryKey: ticketKeys.adminLists() });
      await queryClient.cancelQueries({ queryKey: ticketKeys.adminDetail(ticket.id) });

      const me = queryClient.getQueryData<Me>(meQueryKey);
      const now = new Date().toISOString();
      patchTicket(queryClient, ticket.id, (t) => ({
        ...t,
        status,
        updatedAt: now,
        // Unknown until the server answers; the menus show a spinner meanwhile.
        allowedTransitions: [],
        statusHistory: [
          ...t.statusHistory,
          { status, changedAt: now, changedBy: me?.userId ?? "", changedByEmail: me?.email ?? null },
        ],
      }));
    },

    onSuccess: (updated) => {
      patchTicket(queryClient, updated.id, () => updated);
      toast.success(`Moved to ${statusConfig[updated.status].label}`);
    },

    onError: (error, variables) => {
      const { ticket } = variables;
      patchTicket(queryClient, ticket.id, (t) => ({
        ...t,
        status: ticket.status,
        updatedAt: ticket.updatedAt,
        allowedTransitions: ticket.allowedTransitions,
        statusHistory: ticket.statusHistory,
      }));

      // 4xx (such as 409 "cannot move from Closed to Open"): retrying won't help, so show why.
      const retryable = !isApiError(error) || error.isNetworkError || error.status >= 500;
      toast.error("Couldn't change the status", {
        description: withStatusLabels(apiErrorMessage(error)),
        action: retryable ? { label: "Retry", onClick: () => mutation.mutate(variables) } : undefined,
      });
    },

    onSettled: () => {
      // Refetch so filtered pages drop tickets that no longer match. If another
      // change is still in flight, wait: a refetch now would undo its optimistic status.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      }
    },
  });

  return mutation;
}

/** True while a status change for this ticket is waiting for the server. */
export function useStatusPending(ticketId: string) {
  const pendingIds = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (m) => (m.state.variables as Variables | undefined)?.ticket.id,
  });
  return pendingIds.includes(ticketId);
}
