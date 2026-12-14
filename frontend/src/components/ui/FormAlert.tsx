import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

/** Form-level error (for problems that don't belong to one field). Announced by screen readers. */
export function FormAlert({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-control border border-red-200 bg-danger-soft px-3 py-2 text-sm text-red-800"
    >
      <CircleAlert aria-hidden size={14} className="mt-[3px] shrink-0 text-danger" />
      <span>{children}</span>
    </div>
  );
}
