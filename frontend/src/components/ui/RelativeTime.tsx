import { useNow } from "@/hooks/useNow";
import { formatFullDate, formatRelative, parseApiDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { Tooltip } from "./Tooltip";

/** "2h ago", with the exact date in a tooltip and in the <time> element for screen readers. */
export function RelativeTime({ value, className }: { value: string; className?: string }) {
  const now = useNow();
  const full = formatFullDate(value);
  return (
    <Tooltip content={full}>
      <time
        dateTime={parseApiDate(value).toISOString()}
        aria-label={full}
        className={cn("whitespace-nowrap tabular", className)}
      >
        {formatRelative(value, now)}
      </time>
    </Tooltip>
  );
}
