import { MoreHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import type { Ticket } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/Dropdown";
import { Spinner } from "@/components/ui/Spinner";
import { ticketKey } from "./ticketKey";
import { useCloseTicket } from "./useCloseTicket";

/** Confirmation before the ticket's creator closes it (Closed is final). */
function CloseTicketDialog({
  ticket,
  open,
  onOpenChange,
  close,
}: {
  ticket: Ticket;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  close: ReturnType<typeof useCloseTicket>;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !close.isPending && onOpenChange(next)}
      title="Close this ticket?"
      description="Closed tickets can't be reopened. Create a new ticket if the problem comes back."
      className="max-w-[400px]"
      placement="center"
      onOpenAutoFocus={(e) => {
        // Start on Cancel, so Enter can't close the ticket by accident. (Inside the detail
        // panel, which is itself a dialog, Radix would otherwise pick the ✕ button.)
        e.preventDefault();
        cancelRef.current?.focus();
      }}
      footer={
        <>
          <Button ref={cancelRef} onClick={() => onOpenChange(false)} disabled={close.isPending}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={close.isPending}
            onClick={() => close.mutate(ticket.id, { onSettled: () => onOpenChange(false) })}
          >
            Close ticket
          </Button>
        </>
      }
    />
  );
}

/** "Close ticket" button for the detail panel. */
export function CloseTicketButton({ ticket }: { ticket: Ticket }) {
  const [confirming, setConfirming] = useState(false);
  const close = useCloseTicket();
  return (
    <>
      <Button size="sm" onClick={() => setConfirming(true)}>
        Close ticket
      </Button>
      <CloseTicketDialog ticket={ticket} open={confirming} onOpenChange={setConfirming} close={close} />
    </>
  );
}

/**
 * Row and card "…" menu for the ticket's creator, with "Close ticket" while the API allows it.
 * The dialog stays mounted after the ticket closes, so it can animate out.
 */
export function RowCloseMenu({ ticket }: { ticket: Ticket }) {
  const [confirming, setConfirming] = useState(false);
  const close = useCloseTicket();
  // Opening a dialog while the menu is still closing leaves the page unclickable
  // (both fight over focus), so the dialog opens once the menu has closed.
  const confirmAfterClose = useRef(false);

  return (
    // React bubbles clicks from the dialog's portal up the component tree, through the
    // table row; stop them here so clicking inside the dialog doesn't open the ticket.
    <div data-row-ignore="" onClick={(e) => e.stopPropagation()}>
      {(ticket.requesterCanClose || close.isPending) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={close.isPending}>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ticket ${ticketKey(ticket.id)}`}>
              {close.isPending ? <Spinner size={12} /> : <MoreHorizontal size={16} />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            onCloseAutoFocus={(e) => {
              if (!confirmAfterClose.current) return;
              confirmAfterClose.current = false;
              e.preventDefault(); // the dialog takes focus instead of the "…" button
              setConfirming(true);
            }}
          >
            <DropdownMenuItem onSelect={() => (confirmAfterClose.current = true)}>Close ticket</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <CloseTicketDialog ticket={ticket} open={confirming} onOpenChange={setConfirming} close={close} />
    </div>
  );
}
