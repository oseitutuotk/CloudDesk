import { cn } from "@/lib/cn";

/** The product mark (same drawing as the favicon). */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className={cn("shrink-0", className)}>
      <rect width="32" height="32" rx="7" className="fill-accent" />
      <path d="M9 11.5h14M9 16h14M9 20.5h8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
