import { CircleAlert, RotateCw } from "lucide-react";
import { Button } from "./Button";

interface ErrorStateProps {
  title: string;
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}

/** Inline error block with a retry button, used when a list or panel fails to load. */
export function ErrorState({ title, message, onRetry, retrying }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-5 sm:flex-row sm:items-center">
      <CircleAlert aria-hidden size={18} className="shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{message}</p>
      </div>
      <Button onClick={onRetry} loading={retrying} icon={<RotateCw size={14} />}>
        Try again
      </Button>
    </div>
  );
}
