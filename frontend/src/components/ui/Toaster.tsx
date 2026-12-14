import { CircleAlert, CircleCheck } from "lucide-react";
import { Toaster as Sonner } from "sonner";

/**
 * Toasts appear bottom-right and dismiss after 4s. Sonner announces them in an
 * aria-live region, so screen readers hear them without moving focus.
 */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      duration={4000}
      gap={8}
      icons={{
        success: <CircleCheck size={16} className="text-green-600" />,
        error: <CircleAlert size={16} className="text-danger" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-[var(--width)] items-start gap-2.5 rounded-card border border-line bg-surface p-3 pr-3.5 text-base shadow-overlay",
          icon: "mt-0.5 shrink-0",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "font-medium text-ink",
          description: "text-sm text-muted",
          actionButton:
            "ml-2 shrink-0 self-center rounded-control px-2 py-1 text-sm font-medium text-accent hover:bg-accent-soft",
        },
      }}
    />
  );
}
