import { TICKET_STATUSES, type TicketStatus } from "@/api/types";

/**
 * Labels and colours only. Which statuses a ticket can move to always comes
 * from the API's allowedTransitions; never encode those rules here.
 */
export interface StatusStyle {
  label: string;
  /** Lozenge background and text */
  lozenge: string;
  /** Small dot inside the lozenge */
  dot: string;
  /** Segment colour on the activity timeline rail */
  rail: string;
  /** Outline for the hollow "now" marker on the rail */
  ring: string;
}

export const statusConfig: Record<TicketStatus, StatusStyle> = {
  Open: {
    label: "Open",
    lozenge: "bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
    rail: "bg-blue-300",
    ring: "border-blue-500",
  },
  InProgress: {
    label: "In progress",
    lozenge: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
    rail: "bg-amber-300",
    ring: "border-amber-500",
  },
  Resolved: {
    label: "Resolved",
    lozenge: "bg-green-50 text-green-700",
    dot: "bg-green-500",
    rail: "bg-green-300",
    ring: "border-green-500",
  },
  Closed: {
    label: "Closed",
    lozenge: "bg-gray-100 text-gray-600",
    dot: "bg-gray-400",
    rail: "bg-gray-300",
    ring: "border-gray-500",
  },
};

/** The backend's messages name enum values ("InProgress"); show the labels people see instead. */
export function withStatusLabels(message: string) {
  return TICKET_STATUSES.reduce((text, s) => text.replace(new RegExp(`\\b${s}\\b`, "g"), statusConfig[s].label), message);
}
