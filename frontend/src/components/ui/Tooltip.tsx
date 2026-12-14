import * as RT from "@radix-ui/react-tooltip";
import type { ReactElement, ReactNode } from "react";

export const TooltipProvider = RT.Provider;

/**
 * Wraps a single focusable child. Disabled buttons don't fire pointer events,
 * so wrap those in a <span tabIndex={0}> before passing them in.
 */
export function Tooltip({
  content,
  children,
  side = "top",
}: {
  content: ReactNode;
  children: ReactElement;
  side?: "top" | "bottom" | "left" | "right";
}) {
  if (!content) return children;
  return (
    <RT.Root>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-w-xs rounded-control bg-ink px-2 py-1 text-xs text-white shadow-overlay animate-pop-in data-[state=closed]:animate-pop-out data-[side=top]:[--pop-y:4px]"
        >
          {content}
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  );
}
