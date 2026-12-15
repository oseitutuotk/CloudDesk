import type { StatusHistoryEntry, TicketStatus } from "@/api/types";
import { Lozenge } from "@/components/ui/Lozenge";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { useNow } from "@/hooks/useNow";
import { formatDuration, parseApiDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { statusConfig } from "./statusConfig";

interface ActivityTimelineProps {
  history: StatusHistoryEntry[];
  currentStatus: TicketStatus;
}

/**
 * Status history, newest first, drawn on a "status rail": the line between two
 * entries takes the colour of the status the ticket sat in during that time,
 * so long stretches in one state are visible at a glance.
 */
export function ActivityTimeline({ history, currentStatus }: ActivityTimelineProps) {
  const now = useNow();

  if (history.length === 0) {
    return <p className="text-muted">No activity yet.</p>;
  }

  const ordered = [...history].sort(
    (a, b) => parseApiDate(a.changedAt).getTime() - parseApiDate(b.changedAt).getTime(),
  );
  const latest = ordered[ordered.length - 1]!;
  const sinceLatest = now - parseApiDate(latest.changedAt).getTime();

  // Pair each entry with the one before it (what it changed from).
  const rows = ordered.map((entry, i) => ({ entry, previous: ordered[i - 1] ?? null })).reverse();

  return (
    <ol className="flex flex-col">
      {/* Head of the rail: the current status, still running. */}
      <li className="relative flex gap-3 pb-6">
        <Rail className={statusConfig[currentStatus].rail} />
        <span
          aria-hidden
          className={cn(
            "relative mt-[5px] size-2.5 shrink-0 rounded-full border-2 bg-surface ring-4 ring-surface",
            statusConfig[currentStatus].ring,
          )}
        />
        <p className="text-sm text-muted">
          <span className="font-medium text-ink">Now</span>
          <span className="ml-2">
            {statusConfig[currentStatus].label} for <span className="tabular">{formatDuration(sinceLatest)}</span>
          </span>
        </p>
      </li>

      {rows.map(({ entry, previous }, i) => {
        const isLast = i === rows.length - 1;
        const actor = entry.changedByEmail;
        const timeInPrevious = previous
          ? parseApiDate(entry.changedAt).getTime() - parseApiDate(previous.changedAt).getTime()
          : null;

        return (
          <li key={`${entry.changedAt}-${entry.status}`} className={cn("relative flex gap-3", !isLast && "pb-6")}>
            {/* The segment below this entry is the time spent in the previous status. */}
            {previous && <Rail className={statusConfig[previous.status].rail} />}
            <span
              aria-hidden
              className={cn("relative mt-[5px] size-2.5 shrink-0 rounded-full ring-4 ring-surface", statusConfig[entry.status].dot)}
            />
            <div className="min-w-0 flex-1">
              <p className="leading-5 [overflow-wrap:anywhere]">
                {previous ? (
                  <>
                    {actor ? (
                      <>
                        <span className="font-medium">{actor}</span> moved this to{" "}
                      </>
                    ) : (
                      "Moved to "
                    )}
                    <Lozenge status={entry.status} className="h-5 min-w-0 align-[-4px]" />
                  </>
                ) : actor ? (
                  <>
                    <span className="font-medium">{actor}</span> created this ticket
                  </>
                ) : (
                  "Ticket created"
                )}
              </p>
              <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
                <RelativeTime value={entry.changedAt} />
                {previous && timeInPrevious !== null && (
                  <span>
                    after <span className="tabular">{formatDuration(timeInPrevious)}</span> in{" "}
                    {statusConfig[previous.status].label}
                  </span>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A rail segment from just below this row's dot to the next row's dot. */
function Rail({ className }: { className: string }) {
  return <span aria-hidden className={cn("absolute bottom-0 left-1 top-[19px] w-0.5 rounded-full", className)} />;
}
