import { ChevronDown, MoreHorizontal } from "lucide-react";
import type { Ticket, TicketStatus } from "@/api/types";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/Dropdown";
import { Lozenge } from "@/components/ui/Lozenge";
import { Spinner } from "@/components/ui/Spinner";
import { Tooltip } from "@/components/ui/Tooltip";
import { statusConfig } from "@/features/tickets/statusConfig";
import { ticketKey } from "@/features/tickets/ticketKey";
import { cn } from "@/lib/cn";
import { useStatusPending, useUpdateStatus } from "./useUpdateStatus";

const NO_MOVES = "No status changes available";

/** "Move to" items: only the statuses the API says this ticket can move to now. */
function MoveToItems({ ticket, onSelect }: { ticket: Ticket; onSelect: (status: TicketStatus) => void }) {
  return (
    <>
      <DropdownMenuLabel>Move to</DropdownMenuLabel>
      {ticket.allowedTransitions.length === 0 ? (
        <DropdownMenuItem disabled>{NO_MOVES}</DropdownMenuItem>
      ) : (
        ticket.allowedTransitions.map((status) => (
          <DropdownMenuItem
            key={status}
            onSelect={() => onSelect(status)}
            icon={<span className={cn("size-2 rounded-full", statusConfig[status].dot)} />}
          >
            {statusConfig[status].label}
          </DropdownMenuItem>
        ))
      )}
    </>
  );
}

/** Detail panel: the status lozenge doubles as the menu button. */
export function StatusMenu({ ticket }: { ticket: Ticket }) {
  const { mutate } = useUpdateStatus();
  const pending = useStatusPending(ticket.id);
  const label = statusConfig[ticket.status].label;

  if (!pending && ticket.allowedTransitions.length === 0) {
    // Disabled buttons ignore the pointer, so the tooltip hangs off a focusable wrapper.
    return (
      <Tooltip content={NO_MOVES}>
        <span tabIndex={0} className="inline-flex rounded-full">
          <button type="button" disabled aria-label={`Status: ${label}. ${NO_MOVES}`} className="cursor-not-allowed rounded-full">
            <Lozenge status={ticket.status} />
          </button>
        </span>
      </Tooltip>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={pending}>
        <button
          type="button"
          aria-label={`Status: ${label}. Change status`}
          className="group rounded-full disabled:cursor-progress"
        >
          <Lozenge
            status={ticket.status}
            className="pr-2 transition-shadow group-hover:shadow-[inset_0_0_0_1px_currentColor] group-data-[state=open]:shadow-[inset_0_0_0_1px_currentColor]"
            trailing={
              pending ? <Spinner size={10} /> : <ChevronDown aria-hidden size={12} className="-mr-0.5 opacity-70" />
            }
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <MoveToItems ticket={ticket} onSelect={(status) => mutate({ ticket, status })} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Table row and mobile card: a "…" button with the same "Move to" choices. */
export function RowStatusMenu({ ticket }: { ticket: Ticket }) {
  const { mutate } = useUpdateStatus();
  const pending = useStatusPending(ticket.id);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={pending}>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ticket ${ticketKey(ticket.id)}`}>
          {pending ? <Spinner size={12} /> : <MoreHorizontal size={16} />}
        </Button>
      </DropdownMenuTrigger>
      {/* data-row-ignore: clicks inside the menu bubble to the row (React portals do), and mustn't open the ticket. */}
      <DropdownMenuContent data-row-ignore="">
        <MoveToItems ticket={ticket} onSelect={(status) => mutate({ ticket, status })} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
