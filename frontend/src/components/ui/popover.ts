import { cn } from "@/lib/cn";

/** Shared surface for dropdown menus and select lists. */
export const popoverSurface = cn(
  "z-50 min-w-[180px] overflow-hidden rounded-card border border-line bg-surface p-1 shadow-overlay",
  "data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out data-[side=top]:[--pop-y:4px]",
);

/** Shared row style for menu and select items. Radix sets data-highlighted on hover and arrow keys. */
export const popoverItem = cn(
  "relative flex h-8 cursor-pointer select-none items-center gap-2 rounded-[4px] px-2 text-base text-ink outline-none",
  "data-[highlighted]:bg-hover data-[disabled]:pointer-events-none data-[disabled]:text-faint",
);
