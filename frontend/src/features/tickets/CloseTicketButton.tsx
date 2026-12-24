import { useRef, useState } from "react";
import type { Ticket } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Dialog";
import { useCloseTicket } from "./useCloseTicket";

/** "Close ticket" for the ticket's creator, with a confirmation first (Closed is final). */
export function CloseTicketButton({ ticket }: { ticket: Ticket }) {
  const [confirming, setConfirming] = useState(false);
  const close = useCloseTicket();
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button size="sm" onClick={() => setConfirming(true)}>
        Close ticket
      </Button>
      <Modal
        open={confirming}
        onOpenChange={(next) => !close.isPending && setConfirming(next)}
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
            <Button ref={cancelRef} onClick={() => setConfirming(false)} disabled={close.isPending}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={close.isPending}
              onClick={() => close.mutate(ticket.id, { onSettled: () => setConfirming(false) })}
            >
              Close ticket
            </Button>
          </>
        }
      />
    </>
  );
}
