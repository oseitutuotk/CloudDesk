import { Search, X } from "lucide-react";
import { TICKET_STATUSES, type TicketStatus } from "@/api/types";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/cn";
import { statusConfig } from "./statusConfig";

export type SortKey = "updated" | "created";

const sortOptions = [
  { value: "updated", label: "Last updated" },
  { value: "created", label: "Date created" },
] as const;

interface TicketFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: TicketStatus | null;
  onStatusChange: (value: TicketStatus | null) => void;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  counts: Record<TicketStatus, number> & { all: number };
}

export function TicketFilters(props: TicketFiltersProps) {
  const { search, onSearchChange, status, onStatusChange, sort, onSortChange, counts } = props;

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div role="group" aria-label="Filter by status" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
        <StatusChip label="All" count={counts.all} active={status === null} onClick={() => onStatusChange(null)} />
        {TICKET_STATUSES.map((s) => (
          <StatusChip
            key={s}
            label={statusConfig[s].label}
            dot={statusConfig[s].dot}
            count={counts[s]}
            active={status === s}
            onClick={() => onStatusChange(s)}
          />
        ))}
      </div>

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1 lg:w-64 lg:flex-none">
          <Search aria-hidden size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title or key"
            aria-label="Search tickets"
            className="pl-8 pr-8 [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-[4px] text-muted hover:bg-hover hover:text-ink"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <Select
          value={sort}
          onValueChange={onSortChange}
          options={sortOptions}
          aria-label="Sort tickets"
          className="w-[150px] shrink-0"
        />
      </div>
    </div>
  );
}

function StatusChip({
  label,
  count,
  active,
  dot,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
        active
          ? "border-accent/30 bg-accent-soft font-medium text-accent"
          : "border-line bg-surface text-ink hover:border-line-strong hover:bg-hover",
      )}
    >
      {dot && <span aria-hidden className={cn("size-1.5 rounded-full", dot)} />}
      {label}
      <span className={cn("tabular", active ? "text-accent/80" : "text-muted")}>{count}</span>
    </button>
  );
}
