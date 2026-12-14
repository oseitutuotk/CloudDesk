import { forwardRef, type ReactNode } from "react";
import { motion } from "motion/react";
import type { TicketStatus } from "@/api/types";
import { statusConfig } from "@/features/tickets/statusConfig";
import { cn } from "@/lib/cn";

interface LozengeProps {
  status: TicketStatus;
  /** Extra content after the label, e.g. a chevron when the lozenge is a menu button. */
  trailing?: ReactNode;
  className?: string;
}

/**
 * Status pill. The label is always shown, so colour is never the only signal.
 * When the status changes, the background eases and the label fades in (crossfade).
 */
export const Lozenge = forwardRef<HTMLSpanElement, LozengeProps>(function Lozenge(
  { status, trailing, className },
  ref,
) {
  const config = statusConfig[status];
  return (
    <span
      ref={ref}
      className={cn(
        "inline-flex h-6 min-w-[92px] items-center gap-1.5 whitespace-nowrap rounded-full pl-2 pr-2.5",
        "text-xs font-medium transition-colors duration-150",
        config.lozenge,
        className,
      )}
    >
      <motion.span
        key={status}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="inline-flex items-center gap-1.5"
      >
        <span aria-hidden className={cn("size-1.5 rounded-full", config.dot)} />
        {config.label}
      </motion.span>
      {trailing}
    </span>
  );
});
