import { motion } from "motion/react";
import type { MouseEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Ticket } from "@/api/types";
import { Lozenge } from "@/components/ui/Lozenge";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/cn";
import { PriorityIndicator } from "./PriorityIndicator";
import { ticketKey } from "./ticketKey";

export interface TicketListProps {
  tickets: Ticket[];
  /** Detail URL for a ticket, keeping the current filters in the query string. */
  hrefFor: (ticket: Ticket) => string;
  showRequester?: boolean;
  /** Per-row "…" menu (admin "Move to...", or the requester's "Close ticket"). */
  renderActions?: (ticket: Ticket) => ReactNode;
  /** A just-created ticket gets a background highlight that fades out. */
  highlightId?: string | null;
}

/** Table on desktop, cards below the md breakpoint. */
export function TicketList(props: TicketListProps) {
  return (
    <>
      <TicketTable {...props} />
      <TicketCards {...props} />
    </>
  );
}

const th = "h-10 px-3 text-left text-sm font-medium text-muted first:pl-4 last:pr-4";
const td = "px-3 first:pl-4 last:pr-4";

/** Clicks on links, buttons or menus inside a row shouldn't also trigger the row. */
function isInteractive(target: EventTarget) {
  return target instanceof Element && Boolean(target.closest("a, button, [role='menuitem'], [data-row-ignore]"));
}

function TicketTable({ tickets, hrefFor, showRequester, renderActions, highlightId }: TicketListProps) {
  const navigate = useNavigate();

  const onRowClick = (e: MouseEvent, ticket: Ticket) => {
    if (isInteractive(e.target) || window.getSelection()?.toString()) return;
    navigate(hrefFor(ticket));
  };

  return (
    <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
      <table className="w-full table-fixed border-collapse">
        <thead className="border-b border-line">
          <tr>
            <th scope="col" className={cn(th, "w-[96px]")}>Key</th>
            <th scope="col" className={th}>Title</th>
            {showRequester && <th scope="col" className={cn(th, "hidden w-[200px] lg:table-cell")}>Requester</th>}
            <th scope="col" className={cn(th, "hidden w-[112px] xl:table-cell")}>Priority</th>
            <th scope="col" className={cn(th, "w-[124px]")}>Status</th>
            <th scope="col" className={cn(th, "hidden w-[104px] lg:table-cell")}>Created</th>
            <th scope="col" className={cn(th, "w-[104px]")}>Updated</th>
            {renderActions && (
              <th scope="col" className={cn(th, "w-[56px]")}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <motion.tr
              key={ticket.id}
              onClick={(e) => onRowClick(e, ticket)}
              initial={ticket.id === highlightId ? { backgroundColor: "#dbeafe" } : false}
              animate={{ backgroundColor: "rgba(255,255,255,0)" }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="group h-row cursor-pointer border-b border-line text-base transition-colors last:border-b-0 hover:!bg-hover focus-within:!bg-hover"
            >
              <td className={cn(td, "font-mono text-sm text-muted")}>{ticketKey(ticket.id)}</td>
              <td className={td}>
                <Link
                  to={hrefFor(ticket)}
                  className="block truncate rounded-[2px] font-medium text-ink outline-offset-0 group-hover:text-accent"
                >
                  {ticket.title}
                </Link>
                {/* No room for a Requester column below 1024px: show it under the title instead. */}
                {showRequester && ticket.createdByEmail && (
                  <span className="block truncate text-sm text-muted lg:hidden">{ticket.createdByEmail}</span>
                )}
              </td>
              {showRequester && (
                <td className={cn(td, "hidden text-sm text-muted lg:table-cell")}>
                  {ticket.createdByEmail && (
                    <Tooltip content={ticket.createdByEmail}>
                      <span className="block truncate">
                        {ticket.createdByEmail}
                      </span>
                    </Tooltip>
                  )}
                </td>
              )}
              <td className={cn(td, "hidden xl:table-cell")}>
                <PriorityIndicator priority={ticket.priority} />
              </td>
              <td className={td}>
                <Lozenge status={ticket.status} />
              </td>
              <td className={cn(td, "hidden text-sm text-muted lg:table-cell")}>
                <RelativeTime value={ticket.createdAt} />
              </td>
              <td className={cn(td, "text-sm text-muted")}>
                <RelativeTime value={ticket.updatedAt} />
              </td>
              {renderActions && <td className={cn(td, "text-right")}>{renderActions(ticket)}</td>}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TicketCards({ tickets, hrefFor, showRequester, renderActions, highlightId }: TicketListProps) {
  return (
    <ul className="flex flex-col gap-2 md:hidden">
      {tickets.map((ticket) => (
        <motion.li
          key={ticket.id}
          initial={ticket.id === highlightId ? { backgroundColor: "#dbeafe" } : false}
          animate={{ backgroundColor: "rgba(255,255,255,1)" }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="relative rounded-card border border-line bg-surface p-3.5 transition-[border-color] hover:border-line-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-accent"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-sm text-muted">{ticketKey(ticket.id)}</span>
            <div className="flex items-center gap-1">
              <Lozenge status={ticket.status} />
              {/* Above the stretched link so the menu stays clickable. */}
              {renderActions && <div className="relative z-10">{renderActions(ticket)}</div>}
            </div>
          </div>
          {/* The link's ::after covers the whole card, making the card clickable. */}
          <Link
            to={hrefFor(ticket)}
            className="mt-1.5 line-clamp-2 font-medium text-ink outline-none after:absolute after:inset-0 after:rounded-card"
          >
            {ticket.title}
          </Link>
          {showRequester && ticket.createdByEmail && (
            <p className="mt-1 truncate text-sm text-muted">{ticket.createdByEmail}</p>
          )}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <PriorityIndicator priority={ticket.priority} />
            <span>
              Created <RelativeTime value={ticket.createdAt} />
            </span>
            <span>
              Updated <RelativeTime value={ticket.updatedAt} />
            </span>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

export function TicketTableSkeleton({ rows = 6, showRequester }: { rows?: number; showRequester?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Loading tickets">
      <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
        <div className="h-10 border-b border-line" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex h-row items-center gap-6 border-b border-line px-4 last:border-b-0">
            <Skeleton className="h-3.5 w-14" />
            <div className="flex-1">
              <Skeleton className={cn("h-3.5", ["w-3/5", "w-4/5", "w-2/3", "w-1/2"][i % 4])} />
            </div>
            {showRequester && <Skeleton className="hidden h-3.5 w-36 lg:block" />}
            <Skeleton className="h-6 w-[92px] rounded-full" />
            <Skeleton className="hidden h-3.5 w-14 lg:block" />
            <Skeleton className="h-3.5 w-14" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 md:hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-card border border-line bg-surface p-3.5">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-6 w-[92px] rounded-full" />
            </div>
            <Skeleton className="mt-2.5 h-4 w-4/5" />
            <Skeleton className="mt-3 h-3.5 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
