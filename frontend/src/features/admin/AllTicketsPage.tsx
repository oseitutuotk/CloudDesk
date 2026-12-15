import { Inbox, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { TICKET_STATUSES, type TicketStatus } from "@/api/types";
import { PageContainer, PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { TicketDetailPanel } from "@/features/tickets/TicketDetailPanel";
import { TicketList, TicketTableSkeleton } from "@/features/tickets/TicketTable";
import { statusConfig } from "@/features/tickets/statusConfig";
import { usePanelRoute } from "@/features/tickets/usePanelRoute";
import { cn } from "@/lib/cn";
import { apiErrorMessage } from "@/lib/errors";
import { RowStatusMenu, StatusMenu } from "./StatusMenu";
import { PAGE_SIZES, useAdminListParams, useAdminTickets, type PageSize } from "./useAdminTickets";

type StatusFilter = TicketStatus | "all";

const statusOptions: SelectOption<StatusFilter>[] = [
  { value: "all", label: "All statuses" },
  ...TICKET_STATUSES.map((s) => ({
    value: s,
    label: (
      <span className="flex items-center gap-2">
        <span aria-hidden className={cn("size-2 rounded-full", statusConfig[s].dot)} />
        {statusConfig[s].label}
      </span>
    ),
  })),
];

const sizeOptions: SelectOption<`${PageSize}`>[] = PAGE_SIZES.map((n) => ({ value: `${n}`, label: `${n}` }));

export function AllTicketsPage() {
  const list = useAdminListParams();
  const query = useAdminTickets({ status: list.status ?? undefined, limit: list.size, nextToken: list.nextToken });
  const panel = usePanelRoute();

  const items = query.data?.items ?? [];
  const nextToken = query.data?.nextToken ?? null;
  // Previous page's rows, still shown while this one loads.
  const loadingPage = query.isPlaceholderData;

  const turnPage = (go: () => void) => {
    go();
    window.scrollTo({ top: 0 });
  };

  let content: ReactNode;
  if (query.isPending) {
    content = <TicketTableSkeleton showRequester rows={8} />;
  } else if (query.isError && !query.data) {
    content = (
      <ErrorState
        title="Couldn't load tickets"
        message={apiErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  } else if (items.length === 0) {
    content = (
      <div className="rounded-card border border-line bg-surface">
        {list.page > 1 ? (
          // The API can hand out a token whose page turns out to be empty.
          <EmptyState
            icon={Inbox}
            title="No more tickets"
            description="You've reached the end of the list."
            action={<Button onClick={() => turnPage(list.goFirst)}>Back to page 1</Button>}
          />
        ) : list.status ? (
          <EmptyState
            icon={SearchX}
            title={`No tickets are ${statusConfig[list.status].label.toLowerCase()}`}
            action={<Button onClick={() => list.setStatus(null)}>Show all statuses</Button>}
          />
        ) : (
          <EmptyState icon={Inbox} title="No tickets yet" description="Tickets people create will appear here." />
        )}
      </div>
    );
  } else {
    content = (
      <div aria-busy={loadingPage} className={cn("transition-opacity duration-150", loadingPage && "opacity-60")}>
        <TicketList
          tickets={items}
          hrefFor={(t) => panel.hrefFor(t.id)}
          showRequester
          renderActions={(t) => <RowStatusMenu ticket={t} />}
        />
      </div>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="All tickets"
        actions={
          query.isFetching && !query.isPending ? (
            <span role="status" className="flex items-center gap-2 text-sm text-muted">
              <Spinner size={12} />
              {loadingPage ? "Loading" : "Refreshing"}
            </span>
          ) : undefined
        }
      />

      <div className="flex items-center gap-2">
        <Select<StatusFilter>
          aria-label="Filter by status"
          value={list.status ?? "all"}
          onValueChange={(v) => list.setStatus(v === "all" ? null : v)}
          options={statusOptions}
          className="w-[168px]"
        />
      </div>

      {content}

      {!query.isPending && !(query.isError && !query.data) && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <label className="flex items-center gap-2 text-sm text-muted">
            Rows per page
            <Select<`${PageSize}`>
              aria-label="Rows per page"
              value={`${list.size}`}
              onValueChange={(v) => list.setSize(Number(v) as PageSize)}
              options={sizeOptions}
              className="w-[68px] text-ink"
            />
          </label>
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              disabled={list.page === 1 || loadingPage}
              onClick={() => turnPage(list.goPrevious)}
            >
              Previous
            </Button>
            <span className="min-w-[52px] text-center text-sm text-muted tabular" aria-live="polite">
              Page {list.page}
            </span>
            <Button
              size="sm"
              disabled={!nextToken || loadingPage}
              onClick={() => nextToken && turnPage(() => list.goNext(nextToken))}
            >
              Next
            </Button>
          </div>
        </nav>
      )}

      <TicketDetailPanel
        ticketId={panel.openId}
        mode="admin"
        linkFor={(id) => `/admin/tickets/${id}`}
        onClose={panel.close}
        renderStatus={(t) => <StatusMenu ticket={t} />}
      />
    </PageContainer>
  );
}
