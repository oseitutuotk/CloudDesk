import { apiRequest } from "./apiClient";
import type { CreateTicketRequest, PagedResponse, Ticket, TicketStatus } from "./types";

export interface AdminListParams {
  status?: TicketStatus;
  limit: number;
  nextToken?: string;
}

/**
 * TanStack Query caches data under keys. Keeping every key here means
 * invalidating ["tickets"] refreshes all ticket data in one call.
 */
export const ticketKeys = {
  all: ["tickets"] as const,
  mine: () => ["tickets", "mine"] as const,
  mineDetail: (id: string) => ["tickets", "mine", id] as const,
  adminLists: () => ["tickets", "admin", "list"] as const,
  adminList: (params: AdminListParams) => ["tickets", "admin", "list", params] as const,
  adminDetail: (id: string) => ["tickets", "admin", "detail", id] as const,
};

export function getMyTickets(signal?: AbortSignal) {
  return apiRequest<Ticket[]>("/api/tickets", { signal });
}

export function getMyTicket(id: string, signal?: AbortSignal) {
  return apiRequest<Ticket>(`/api/tickets/${encodeURIComponent(id)}`, { signal });
}

export function createTicket(body: CreateTicketRequest) {
  return apiRequest<Ticket>("/api/tickets", { method: "POST", body });
}

/** The creator closes their own ticket. 404 if it isn't theirs, 409 if its status doesn't allow it. */
export function closeMyTicket(id: string) {
  return apiRequest<Ticket>(`/api/tickets/${encodeURIComponent(id)}/close`, { method: "POST" });
}

export function getAdminTicket(id: string, signal?: AbortSignal) {
  return apiRequest<Ticket>(`/api/admin/tickets/${encodeURIComponent(id)}`, { signal });
}

export function listAdminTickets(params: AdminListParams, signal?: AbortSignal) {
  return apiRequest<PagedResponse<Ticket>>("/api/admin/tickets", {
    signal,
    query: { status: params.status, limit: params.limit, nextToken: params.nextToken },
  });
}

export function updateTicketStatus(id: string, status: TicketStatus) {
  return apiRequest<Ticket>(`/api/admin/tickets/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: { status },
  });
}
