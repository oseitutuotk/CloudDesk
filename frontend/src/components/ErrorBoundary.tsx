import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

interface Props {
  children: ReactNode;
  /** When this changes (e.g. the URL), a shown error is cleared and the page renders again. */
  resetKey?: unknown;
}

interface State {
  error: Error | null;
}

/**
 * If a component throws while rendering, React unmounts everything above it
 * up to the nearest error boundary; with none, the whole app goes blank.
 * This catches the error and shows it in place of the page, so the sidebar,
 * top bar and browser navigation keep working.
 *
 * Error boundaries must be class components: React has no hook for this.
 * AppShell passes the URL as resetKey, so navigating (or Back) clears the error.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="px-4 py-6 md:px-8 md:py-7">
        <ErrorState
          title="Something went wrong on this page"
          message={
            import.meta.env.DEV
              ? this.state.error.message
              : "Try again. If it keeps happening, reload the page."
          }
          onRetry={() => this.setState({ error: null })}
        />
      </div>
    );
  }
}
