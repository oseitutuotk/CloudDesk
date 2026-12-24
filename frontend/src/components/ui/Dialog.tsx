import * as RD from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

/*
 * How the animation works: Radix normally removes the dialog from the DOM the
 * instant it closes, which leaves no time for an exit animation. With
 * forceMount, Radix leaves mounting to us, and motion's AnimatePresence keeps
 * the element around until its `exit` animation finishes.
 */

type ContentEvents = Pick<
  ComponentPropsWithoutRef<typeof RD.Content>,
  "onEscapeKeyDown" | "onInteractOutside" | "onOpenAutoFocus" | "onCloseAutoFocus"
>;

const overlayClasses = "fixed inset-0 z-40 bg-ink/30";

interface ModalProps extends ContentEvents {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  /**
   * "top" (default): sits near the top, so content that grows (a textarea)
   * extends downwards instead of shifting the dialog. "center": vertically
   * centred, for short fixed-size dialogs such as confirmations.
   */
  placement?: "top" | "center";
}

/** Centered dialog: fade + scale from 0.98 over 150ms. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  placement = "top",
  ...events
}: ModalProps) {
  const reduce = useReducedMotion();
  const scale = reduce ? 1 : 0.98;

  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RD.Portal forceMount>
            {/* The overlay also positions and scrolls the dialog (see placement). */}
            <RD.Overlay asChild forceMount>
              <motion.div
                className={cn(
                  overlayClasses,
                  "z-50 grid justify-items-center overflow-y-auto p-4",
                  placement === "center" ? "items-center sm:p-6" : "items-start sm:px-6 sm:pb-6 sm:pt-[10vh]",
                )}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <RD.Content
                  asChild
                  forceMount
                  {...events}
                  {...(description ? {} : { "aria-describedby": undefined })}
                >
                  <motion.div
                    initial={{ opacity: 0, scale }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "w-full max-w-[560px] rounded-card border border-line bg-surface shadow-overlay focus:outline-none",
                      className,
                    )}
                  >
                    <header className="flex items-start justify-between gap-4 pb-4 pl-5 pr-3 pt-3">
                      <div className="pt-1">
                        <RD.Title className="text-md font-semibold">{title}</RD.Title>
                        {description && (
                          <RD.Description className="mt-0.5 text-sm text-muted">
                            {description}
                          </RD.Description>
                        )}
                      </div>
                      <RD.Close asChild>
                        <Button variant="ghost" size="icon" aria-label="Close">
                          <X size={16} />
                        </Button>
                      </RD.Close>
                    </header>
                    {children && <div className="px-5 pb-5">{children}</div>}
                    {footer && (
                      <footer className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">
                        {footer}
                      </footer>
                    )}
                  </motion.div>
                </RD.Content>
              </motion.div>
            </RD.Overlay>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}

interface SheetProps extends ContentEvents {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Read by screen readers; shown visually only if you render it yourself. */
  title: string;
  side?: "left" | "right";
  children: ReactNode;
  className?: string;
}

/** Edge panel (detail slide-over, mobile nav drawer): slides in over 200ms, overlay fades. */
export function Sheet({ open, onOpenChange, title, side = "right", children, className, ...events }: SheetProps) {
  const reduce = useReducedMotion();
  const offscreen = reduce ? 0 : side === "right" ? "100%" : "-100%";

  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RD.Portal forceMount>
            <RD.Overlay asChild forceMount>
              <motion.div
                className={overlayClasses}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </RD.Overlay>
            <RD.Content asChild forceMount aria-describedby={undefined} {...events}>
              <motion.div
                initial={{ x: offscreen, opacity: reduce ? 0 : 1 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: offscreen, opacity: reduce ? 0 : 1 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={cn(
                  "fixed inset-y-0 z-50 flex h-dvh flex-col bg-surface shadow-overlay focus:outline-none",
                  side === "right" ? "right-0 border-l border-line" : "left-0 border-r border-line",
                  className,
                )}
              >
                <RD.Title className="sr-only">{title}</RD.Title>
                {children}
              </motion.div>
            </RD.Content>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}

export const SheetClose = RD.Close;
