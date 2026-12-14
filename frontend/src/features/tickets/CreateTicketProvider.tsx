import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface CreateTicketContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const CreateTicketContext = createContext<CreateTicketContextValue | null>(null);

/**
 * Lets any part of the app (top bar, empty state, keyboard shortcut) open the
 * one Create ticket modal. The modal itself is added in the create-modal step.
 */
export function CreateTicketProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const value = useMemo(
    () => ({ isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) }),
    [isOpen],
  );
  return <CreateTicketContext.Provider value={value}>{children}</CreateTicketContext.Provider>;
}

export function useCreateTicket() {
  const context = useContext(CreateTicketContext);
  if (!context) throw new Error("useCreateTicket must be used inside CreateTicketProvider");
  return context;
}
