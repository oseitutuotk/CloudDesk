import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { listAdminTickets, ticketKeys, type AdminListParams } from "@/api/tickets";
import { TICKET_STATUSES, type TicketStatus } from "@/api/types";

export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
const DEFAULT_SIZE: PageSize = 20;

/*
 * Everything lives in the URL: ?status=Open&size=20&cursor=a&cursor=b
 *
 * The API pages with tokens, not page numbers: each response carries the
 * nextToken that fetches the page after it. Each "cursor" is the token that
 * fetched one page after the first, so the list of cursors is a stack:
 * Next pushes the response's nextToken, Previous pops the last one, and the
 * page number is the stack's height plus one.
 */
export function useAdminListParams() {
  const [params, setParams] = useSearchParams();

  const rawStatus = params.get("status");
  const status = TICKET_STATUSES.includes(rawStatus as TicketStatus) ? (rawStatus as TicketStatus) : null;
  const rawSize = Number(params.get("size"));
  const size: PageSize = PAGE_SIZES.includes(rawSize as PageSize) ? (rawSize as PageSize) : DEFAULT_SIZE;
  const cursors = params.getAll("cursor");

  const change = (edit: (next: URLSearchParams) => void) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      edit(next);
      return next;
    });

  return {
    status,
    size,
    page: cursors.length + 1,
    nextToken: cursors.at(-1),
    // A token belongs to one filter and page size, so changing either starts again at page 1.
    setStatus: (value: TicketStatus | null) =>
      change((next) => {
        next.delete("cursor");
        if (value) next.set("status", value);
        else next.delete("status");
      }),
    setSize: (value: PageSize) =>
      change((next) => {
        next.delete("cursor");
        if (value === DEFAULT_SIZE) next.delete("size");
        else next.set("size", String(value));
      }),
    goNext: (token: string) => change((next) => next.append("cursor", token)),
    goPrevious: () =>
      change((next) => {
        next.delete("cursor");
        for (const c of cursors.slice(0, -1)) next.append("cursor", c);
      }),
    goFirst: () => change((next) => next.delete("cursor")),
  };
}

export function useAdminTickets(params: AdminListParams) {
  return useQuery({
    queryKey: ticketKeys.adminList(params),
    queryFn: ({ signal }) => listAdminTickets(params, signal),
    // While the next page loads, keep showing the current one (dimmed) instead of a skeleton.
    placeholderData: keepPreviousData,
  });
}
