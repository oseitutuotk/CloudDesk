import { Inbox, Plus, SearchX } from "lucide-react";
import { useMemo } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { TICKET_STATUSES, type Ticket, type TicketStatus } from "@/api/types";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Spinner } from "@/components/ui/Spinner";
import { apiErrorMessage } from "@/lib/errors";
import { parseApiDate } from "@/lib/dates";
import { useCreateTicket } from "./CreateTicketProvider";
import { TicketFilters, type SortKey } from "./TicketFilters";
import { TicketDetailPanel } from "./TicketDetailPanel";
import { TicketList, TicketTableSkeleton } from "./TicketTable";
import { ticketKey } from "./ticketKey";
import { useMyTickets } from "./useMyTickets";

/*
 * Filters live in the URL (?q=&status=&sort=) so refresh, back/forward and
 * opening a ticket all keep them. The whole list is loaded at once, so
 * searching and filtering happen in the browser.
 */
function useListParams() {
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get("status");
  const status = TICKET_STATUSES.includes(rawStatus as TicketStatus) ? (rawStatus as TicketStatus) : null;
  const sort: SortKey = params.get("sort") === "created" ? "created" : "updated";
  const search = params.get("q") ?? "";

  const update = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      // Typing in search shouldn't add a history entry per keystroke.
      { replace: true },
    );

  return { status, sort, search, update };
}

export function MyTicketsPage() {
  const query = useMyTickets();
  const { open: openCreate, highlightId } = useCreateTicket();
  const location = useLocation();
  const { status, sort, search, update } = useListParams();
  const tickets = useMemo(() => query.data ?? [], [query.data]);

  const counts = useMemo(() => {
    const result = { all: tickets.length, Open: 0, InProgress: 0, Resolved: 0, Closed: 0 };
    for (const t of tickets) result[t.status] += 1;
    return result;
  }, [tickets]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase().replace(/^#/, "");
    const field = sort === "created" ? "createdAt" : "updatedAt";
    return tickets
      .filter((t) => !status || t.status === status)
      .filter(
        (t) =>
          !term ||
          t.title.toLowerCase().includes(term) ||
          ticketKey(t.id).slice(1).toLowerCase().startsWith(term),
      )
      .sort((a, b) => parseApiDate(b[field]).getTime() - parseApiDate(a[field]).getTime());
  }, [tickets, status, search, sort]);

  // This page is mounted at "/tickets/*": the part after it ("*") is the open ticket's id.
  const navigate = useNavigate();
  const openId = useParams()["*"] || null;
  const basePath = openId ? location.pathname.slice(0, -(openId.length + 1)) : location.pathname.replace(/\/$/, "");
  const hrefFor = (t: Ticket) => `${basePath}/${t.id}${location.search}`;
  const closePanel = () => navigate({ pathname: basePath, search: location.search });
  const hasFilters = Boolean(status || search);

  return (
    <PageContainer>
      <PageHeader
        title="My tickets"
        actions={
          query.isFetching && !query.isPending ? (
            <span role="status" className="flex items-center gap-2 text-sm text-muted">
              <Spinner size={12} />
              Refreshing
            </span>
          ) : undefined
        }
      />

      {query.isPending ? (
        <TicketTableSkeleton />
      ) : query.isError ? (
        <ErrorState
          title="Couldn't load your tickets"
          message={apiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : tickets.length === 0 ? (
        <div className="rounded-card border border-line bg-surface">
          <EmptyState
            icon={Inbox}
            title="No tickets yet"
            description="When something isn't working, create a ticket and the support team will pick it up."
            action={
              <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>
                Create ticket
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <TicketFilters
            search={search}
            onSearchChange={(v) => update({ q: v })}
            status={status}
            onStatusChange={(s) => update({ status: s })}
            sort={sort}
            onSortChange={(s) => update({ sort: s === "updated" ? null : s })}
            counts={counts}
          />
          {visible.length === 0 ? (
            <div className="rounded-card border border-line bg-surface">
              <EmptyState
                icon={SearchX}
                title="No tickets match these filters"
                action={<Button onClick={() => update({ q: null, status: null })}>Clear filters</Button>}
              />
            </div>
          ) : (
            <TicketList tickets={visible} hrefFor={hrefFor} highlightId={highlightId} />
          )}
          {hasFilters && visible.length > 0 && (
            <p className="text-sm text-muted tabular" aria-live="polite">
              Showing {visible.length} of {tickets.length}
            </p>
          )}
        </>
      )}

      <TicketDetailPanel
        ticketId={openId}
        mode="user"
        linkFor={(id) => `/tickets/${id}`}
        onClose={closePanel}
      />
    </PageContainer>
  );
}
