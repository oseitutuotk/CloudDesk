import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Ticket } from "@/api/types";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";
import { CreateTicketModal } from "./CreateTicketModal";

interface CreateTicketContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  /** The ticket created a moment ago, so the list can highlight its row. */
  highlightId: string | null;
}

const CreateTicketContext = createContext<CreateTicketContextValue | null>(null);

/**
 * Owns the one Create ticket modal. The top bar, the empty state and the
 * "C" shortcut all open it through useCreateTicket().
 */
export function CreateTicketProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  useKeyboardShortcut("c", open);

  // The row highlight lasts 1.5s; forget the id shortly after.
  useEffect(() => {
    if (!highlightId) return;
    const timer = setTimeout(() => setHighlightId(null), 2000);
    return () => clearTimeout(timer);
  }, [highlightId]);

  const onCreated = useCallback((ticket: Ticket) => setHighlightId(ticket.id), []);

  const value = useMemo(() => ({ isOpen, open, close, highlightId }), [isOpen, open, close, highlightId]);

  return (
    <CreateTicketContext.Provider value={value}>
      {children}
      <CreateTicketModal open={isOpen} onClose={close} onCreated={onCreated} />
    </CreateTicketContext.Provider>
  );
}

export function useCreateTicket() {
  const context = useContext(CreateTicketContext);
  if (!context) throw new Error("useCreateTicket must be used inside CreateTicketProvider");
  return context;
}
