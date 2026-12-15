import * as RD from "@radix-ui/react-dropdown-menu";
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { popoverItem, popoverSurface } from "./popover";

export const DropdownMenu = RD.Root;
export const DropdownMenuTrigger = RD.Trigger;

export const DropdownMenuContent = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof RD.Content>
>(function DropdownMenuContent({ className, sideOffset = 4, align = "end", ...props }, ref) {
  return (
    <RD.Portal>
      <RD.Content
        ref={ref}
        sideOffset={sideOffset}
        align={align}
        collisionPadding={8}
        className={cn(popoverSurface, className)}
        {...props}
      />
    </RD.Portal>
  );
});

export const DropdownMenuItem = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof RD.Item> & {
    icon?: ReactNode;
    /** "danger": neutral at rest, red when highlighted (hover or arrow keys), e.g. Sign out. */
    tone?: "default" | "danger";
  }
>(function DropdownMenuItem({ className, icon, tone = "default", children, ...props }, ref) {
  return (
    <RD.Item
      ref={ref}
      className={cn(
        popoverItem,
        tone === "danger" && "group data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger",
        className,
      )}
      {...props}
    >
      {icon && (
        <span
          className={cn(
            "grid w-4 shrink-0 place-items-center text-muted",
            tone === "danger" && "group-data-[highlighted]:text-danger",
          )}
        >
          {icon}
        </span>
      )}
      {children}
    </RD.Item>
  );
});

export function DropdownMenuLabel({ className, ...props }: ComponentPropsWithoutRef<typeof RD.Label>) {
  return <RD.Label className={cn("px-2 pb-1 pt-1.5 text-xs text-muted", className)} {...props} />;
}

export function DropdownMenuSeparator() {
  return <RD.Separator className="-mx-1 my-1 h-px bg-line" />;
}
