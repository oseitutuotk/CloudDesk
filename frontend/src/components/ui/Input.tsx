import {
  forwardRef,
  useCallback,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";

/** Shared look for text inputs, textareas and select triggers. */
export const controlClasses = cn(
  "w-full rounded-control border border-line bg-surface text-base text-ink placeholder:text-faint",
  "transition-[border-color,box-shadow] duration-100 hover:border-line-strong",
  "focus-visible:outline-none focus:border-accent focus:ring-3 focus:ring-accent/15",
  "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15",
  "disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted",
);

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(controlClasses, "h-8 px-2.5", className)} {...props} />;
  },
);

export const PasswordInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function PasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        className={cn("pr-9", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-control text-muted hover:text-ink"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Grow with the content up to maxHeight, then scroll. */
  autoGrow?: boolean;
  maxHeight?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, autoGrow, maxHeight = 360, onInput, ...props },
  ref,
) {
  const inner = useRef<HTMLTextAreaElement>(null);
  // Hand the real element to the parent ref (react-hook-form's register needs it).
  useImperativeHandle(ref, () => inner.current!);

  const resize = useCallback(() => {
    const el = inner.current;
    if (!el || !autoGrow) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [autoGrow, maxHeight]);

  useLayoutEffect(resize, [resize, props.value]);

  return (
    <textarea
      ref={inner}
      rows={4}
      onInput={(e) => {
        resize();
        onInput?.(e);
      }}
      className={cn(controlClasses, "block min-h-24 resize-none px-2.5 py-1.5 leading-5", className)}
      {...props}
    />
  );
});

/** Props a Field hands to its control so the label and error are wired up. */
export interface FieldControlProps {
  id: string;
  "aria-invalid": boolean | undefined;
  "aria-describedby": string | undefined;
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Shown at the right end of the label row, e.g. a link or a counter. */
  labelAside?: ReactNode;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * Label + control + error/hint, with ids connected for screen readers.
 * Children is a function so the control gets the right id and aria props:
 *   <Field label="Email" error={...}>{(p) => <Input {...p} />}</Field>
 */
export function Field({ label, error, hint, labelAside, className, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        {labelAside}
      </div>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": hasMessage ? messageId : undefined,
      })}
      {error ? (
        <p id={messageId} className="flex items-start gap-1.5 text-sm text-danger">
          <CircleAlert aria-hidden size={14} className="mt-[3px] shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <div id={messageId} className="text-sm text-muted">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
