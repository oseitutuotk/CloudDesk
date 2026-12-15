import type { TicketPriority } from "@/api/types";
import { cn } from "@/lib/cn";
import { priorityConfig } from "./fieldConfig";

const BARS = [
  { x: 1, h: 5 },
  { x: 5.5, h: 8 },
  { x: 10, h: 11 },
] as const;

export function PriorityIndicator({
  priority,
  className,
}: {
  priority: TicketPriority;
  className?: string;
}) {
  const { label, level, bar: barColour } = priorityConfig[priority];
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm text-ink", className)}>
      <svg aria-hidden width="14" height="12" viewBox="0 0 14 12" className="shrink-0">
        {BARS.map((bar, i) => (
          <rect
            key={bar.x}
            x={bar.x}
            y={12 - bar.h}
            width="3"
            height={bar.h}
            rx="1"
            className={i < level ? barColour : "fill-gray-200"}
          />
        ))}
      </svg>
      {label}
    </span>
  );
}
