import { Check, Circle, X } from "lucide-react";
import { passwordRules } from "@/lib/validation";
import { cn } from "@/lib/cn";

/** Live list of the pool's password rules. After a failed submit, unmet rules turn red. */
export function PasswordChecklist({ value, showErrors }: { value: string; showErrors?: boolean }) {
  return (
    <ul aria-label="Password requirements" className="grid grid-cols-1 gap-x-4 gap-y-1 min-[400px]:grid-cols-2">
      {passwordRules.map((rule) => {
        const met = rule.test(value);
        const failed = !met && showErrors;
        return (
          <li
            key={rule.id}
            className={cn(
              "flex items-center gap-1.5 text-sm transition-colors duration-100",
              met ? "text-ink" : failed ? "text-danger" : "text-muted",
            )}
          >
            {met ? (
              <Check aria-hidden size={14} strokeWidth={2.5} className="text-green-600" />
            ) : failed ? (
              <X aria-hidden size={14} strokeWidth={2.5} />
            ) : (
              <Circle aria-hidden size={12} className="mx-px text-faint" />
            )}
            {rule.label}
            <span className="sr-only">{met ? "(done)" : "(not yet)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
