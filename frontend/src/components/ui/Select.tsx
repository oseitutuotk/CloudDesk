import * as RS from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { controlClasses } from "./Input";
import { popoverItem, popoverSurface } from "./popover";

export interface SelectOption<T extends string> {
  value: T;
  label: ReactNode;
}

interface SelectProps<T extends string> {
  value: T | undefined;
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  placeholder?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  onBlur?: () => void;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

export function Select<T extends string>({
  value,
  onValueChange,
  options,
  placeholder = "Select",
  className,
  ...triggerProps
}: SelectProps<T>) {
  return (
    // An empty string shows the placeholder; Radix keeps the component controlled either way.
    <RS.Root value={value ?? ""} onValueChange={(v) => onValueChange(v as T)} disabled={triggerProps.disabled}>
      <RS.Trigger
        {...triggerProps}
        className={cn(
          controlClasses,
          "flex h-8 items-center justify-between gap-2 px-2.5 text-left data-[placeholder]:text-faint",
          className,
        )}
      >
        <RS.Value placeholder={placeholder} />
        <RS.Icon>
          <ChevronDown aria-hidden size={14} className="text-muted" />
        </RS.Icon>
      </RS.Trigger>
      <RS.Portal>
        <RS.Content
          position="popper"
          sideOffset={4}
          collisionPadding={8}
          className={cn(
            popoverSurface,
            "w-[var(--radix-select-trigger-width)] max-h-[var(--radix-select-content-available-height)]",
          )}
        >
          <RS.Viewport>
            {options.map((option) => (
              <RS.Item key={option.value} value={option.value} className={cn(popoverItem, "pr-8")}>
                <RS.ItemText>{option.label}</RS.ItemText>
                <RS.ItemIndicator className="absolute right-2 inline-flex">
                  <Check aria-hidden size={14} className="text-accent" />
                </RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  );
}
