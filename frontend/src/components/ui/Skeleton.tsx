import { cn } from "@/lib/cn";

/** A grey block that pulses. Size it to match the content it stands in for. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-control bg-line/70", className)} />;
}
