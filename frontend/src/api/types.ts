/**
 * Mirrors backend/CloudDesk.Api (Dtos/, Models/TicketEnums.cs).
 * The backend serializes enums as strings (JsonStringEnumConverter)
 * and properties in camelCase.
 */

export const TICKET_STATUSES = ["Open", "InProgress", "Resolved", "Closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["Low", "Medium", "High"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_CATEGORIES = [
  "TechnicalSupport",
  "AccountIssues",
  "SoftwareIssues",
  "GeneralEnquiry",
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

/** One entry per status the ticket has been in, oldest first. */
export interface StatusHistoryEntry {
  status: TicketStatus;
  changedAt: string;
  /** Cognito user id (sub) of whoever made the change. */
  changedBy: string;
  changedByEmail: string | null;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  statusHistory: StatusHistoryEntry[];
  createdByEmail: string | null;
  allowedTransitions: TicketStatus[];
  /** Whether the ticket's creator may close it themselves (the backend decides: Open or Resolved). */
  requesterCanClose: boolean;
}

export interface PagedResponse<T> {
  items: T[];
  nextToken: string | null;
}

export interface Me {
  userId: string;
  email: string | null;
  groups: string[];
  isAdmin: boolean;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

export interface UpdateStatusRequest {
  status: TicketStatus;
}
