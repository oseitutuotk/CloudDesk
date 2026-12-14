import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once all boxes are filled, e.g. to submit straight away. */
  onComplete?: (value: string) => void;
  length?: number;
  id?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

/**
 * One-time code entered as separate boxes. The value is always a contiguous
 * string of digits ("482"), so boxes can't be filled out of order. Typing
 * advances, Backspace steps back, paste and SMS/email autofill spread
 * across the boxes.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  id,
  disabled,
  autoFocus,
  ...aria
}: CodeInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focusBox = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
    return clean;
  };

  const handleChange = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return;
    if (digits.length > 1) {
      // Autofill delivers the whole code into one box.
      const next = commit(value.slice(0, i) + digits);
      focusBox(next.length);
      return;
    }
    commit(value.slice(0, i) + digits + value.slice(i + 1));
    focusBox(i + 1);
  };

  const handleKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) {
        commit(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        commit(value.slice(0, i - 1) + value.slice(i));
        focusBox(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusBox(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusBox(Math.min(i + 1, value.length));
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const next = commit(e.clipboardData.getData("text"));
    focusBox(next.length);
  };

  return (
    <div role="group" aria-label="Verification code" className="flex gap-2">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={i === 0 ? id : undefined}
          aria-label={`Digit ${i + 1} of ${length}`}
          aria-invalid={aria["aria-invalid"]}
          aria-describedby={i === 0 ? aria["aria-describedby"] : undefined}
          value={value[i] ?? ""}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && i === 0}
          disabled={disabled}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => {
            // Don't let focus land past the first empty box.
            if (i > value.length) focusBox(value.length);
            else e.target.select();
          }}
          className={cn(
            "h-12 w-11 rounded-control border border-line bg-surface text-center text-[18px] font-medium text-ink tabular",
            "transition-[border-color,box-shadow] duration-100 hover:border-line-strong",
            "focus-visible:outline-none focus:border-accent focus:ring-3 focus:ring-accent/15",
            "aria-[invalid=true]:border-danger disabled:bg-canvas disabled:text-muted",
          )}
        />
      ))}
    </div>
  );
}
