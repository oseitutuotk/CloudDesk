import { FileQuestion, Link2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { isApiError } from "@/api/apiClient";
import type { Ticket } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetClose } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Lozenge } from "@/components/ui/Lozenge";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { apiErrorMessage } from "@/lib/errors";
import { ActivityTimeline } from "./ActivityTimeline";
import { CloseTicketButton } from "./CloseTicket";
import { categoryConfig } from "./fieldConfig";
import { PriorityIndicator } from "./PriorityIndicator";
import { ticketKey } from "./ticketKey";
import { useTicketDetail, type DetailMode } from "./useTicketDetail";

interface TicketDetailPanelProps {
  /** The ticket in the URL, or null when no ticket is open. */
  ticketId: string | null;
  mode: DetailMode;
  /** Path of the detail page for a ticket, used by "Copy link". */
  linkFor: (id: string) => string;
  onClose: () => void;
  /** Admin view: replaces the read-only status lozenge (the status menu). */
  renderStatus?: (ticket: Ticket) => ReactNode;
}

/**
 * Right-hand slide-over showing one ticket over the list. Driven by the URL:
 * a ticket id opens it, closing navigates back to the list.
 */
export function TicketDetailPanel({ ticketId, mode, linkFor, onClose, renderStatus }: TicketDetailPanelProps) {
  // Keep showing the last ticket while the panel slides out.
  const [shownId, setShownId] = useState(ticketId);
  if (ticketId && ticketId !== shownId) setShownId(ticketId);

  return (
    <Sheet
      open={Boolean(ticketId)}
      onOpenChange={(open) => !open && onClose()}
      title="Ticket details"
      className="w-full sm:w-[640px]"
      onOpenAutoFocus={(e) => {
        // Radix would focus the first button (Copy link), popping its tooltip.
        // Focus the panel itself instead; Tab then starts from the top.
        e.preventDefault();
        (e.currentTarget as HTMLElement | null)?.focus();
      }}
    >
      {shownId && (
        <PanelContent
          key={shownId}
          id={shownId}
          mode={mode}
          link={linkFor(shownId)}
          onClose={onClose}
          renderStatus={renderStatus}
        />
      )}
    </Sheet>
  );
}

function PanelContent({
  id,
  mode,
  link,
  onClose,
  renderStatus,
}: {
  id: string;
  mode: DetailMode;
  link: string;
  onClose: () => void;
  renderStatus?: (ticket: Ticket) => ReactNode;
}) {
  const query = useTicketDetail(id, mode);
  const ticket = query.data;
  useDocumentTitle(ticket?.title);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${link}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const notFound = isApiError(query.error) && query.error.status === 404;

  return (
    <>
      <div className="flex h-topbar shrink-0 items-center gap-1 border-b border-line pl-5 pr-3 sm:pl-6">
        <span className="font-mono text-sm text-muted">{ticketKey(id)}</span>
        <Tooltip content="Copy link">
          <Button variant="ghost" size="icon-sm" aria-label="Copy link to this ticket" onClick={copyLink}>
            <Link2 size={14} />
          </Button>
        </Tooltip>
        <div className="flex-1" />
        <SheetClose asChild>
          <Button variant="ghost" size="icon" aria-label="Close">
            <X size={16} />
          </Button>
        </SheetClose>
      </div>

      <div className="flex-1 overflow-y-auto">
        {ticket ? (
          <TicketBody ticket={ticket} mode={mode} renderStatus={renderStatus} />
        ) : query.isPending ? (
          <PanelSkeleton />
        ) : notFound ? (
          <EmptyState
            icon={FileQuestion}
            title="Ticket not found"
            description="It may have been removed, or you don't have access to it."
            action={<Button onClick={onClose}>Back to tickets</Button>}
          />
        ) : (
          <div className="p-6">
            <ErrorState
              title="Couldn't load this ticket"
              message={apiErrorMessage(query.error)}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          </div>
        )}
      </div>
    </>
  );
}

/*
 * Two columns from the sm breakpoint: title, description and activity on the
 * left; details on the right. On phones the details sit under the title.
 */
const layout =
  "grid gap-x-8 gap-y-6 px-5 py-6 sm:px-6 [grid-template-areas:'title'_'details'_'body'] sm:grid-cols-[minmax(0,1fr)_176px] sm:[grid-template-areas:'title_details'_'body_details']";

function TicketBody({
  ticket,
  mode,
  renderStatus,
}: {
  ticket: Ticket;
  mode: DetailMode;
  renderStatus?: (ticket: Ticket) => ReactNode;
}) {
  return (
    <div className={layout}>
      <h2 className="text-title font-semibold [grid-area:title] [overflow-wrap:anywhere]">{ticket.title}</h2>

      <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-4 [grid-area:details] sm:grid-cols-1">
        <DetailRow label="Status">
          {renderStatus ? renderStatus(ticket) : <Lozenge status={ticket.status} />}
          {/* The creator can close it themselves while it's Open or Resolved (the API decides).
              Hidden when a status menu is shown (admins), which already offers Closed. */}
          {mode === "user" && !renderStatus && ticket.requesterCanClose && (
            <div className="mt-2">
              <CloseTicketButton ticket={ticket} />
            </div>
          )}
        </DetailRow>
        {mode === "admin" && ticket.createdByEmail && (
          <DetailRow label="Requester">
            <Tooltip content={ticket.createdByEmail}>
              <span className="block truncate">{ticket.createdByEmail}</span>
            </Tooltip>
          </DetailRow>
        )}
        <DetailRow label="Priority">
          <PriorityIndicator priority={ticket.priority} />
        </DetailRow>
        <DetailRow label="Category">{categoryConfig[ticket.category].label}</DetailRow>
        <DetailRow label="Created">
          <RelativeTime value={ticket.createdAt} />
        </DetailRow>
        <DetailRow label="Updated">
          <RelativeTime value={ticket.updatedAt} />
        </DetailRow>
      </dl>

      <div className="min-w-0 [grid-area:body]">
        <p className="whitespace-pre-wrap leading-6 text-ink [overflow-wrap:anywhere]">{ticket.description}</p>

        <section aria-labelledby="activity-heading" className="mt-8 border-t border-line pt-6">
          <h3 id="activity-heading" className="mb-4 font-semibold">
            Activity
          </h3>
          <ActivityTimeline history={ticket.statusHistory} currentStatus={ticket.status} />
        </section>
      </div>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="mb-1 text-xs text-muted">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading ticket" className={layout}>
      <Skeleton className="h-6 w-4/5 [grid-area:title]" />
      <div className="grid grid-cols-2 content-start gap-4 [grid-area:details] sm:grid-cols-1">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-12" />
            <Skeleton className={i === 0 ? "h-6 w-[92px] rounded-full" : "h-3.5 w-24"} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 [grid-area:body]">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-3/5" />
        <Skeleton className="mt-8 h-4 w-20" />
        <Skeleton className="mt-2 h-3.5 w-2/3" />
        <Skeleton className="h-3.5 w-1/2" />
      </div>
    </div>
  );
}
