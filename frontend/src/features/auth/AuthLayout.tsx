import type { ReactNode } from "react";
import { LogoMark } from "@/components/layout/LogoMark";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Line under the card, e.g. "Don't have an account? Create one". */
  footer?: ReactNode;
}

/** Every auth screen uses this card, so they share one width and rhythm. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  useDocumentTitle(title);
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-10 sm:justify-center sm:py-16">
      <div className="w-full max-w-[400px]">
        <div className="rounded-card border border-line bg-surface px-6 pb-7 pt-6 sm:px-8 sm:pt-7">
          <LogoMark className="mb-6" />
          <h1 className="text-title font-semibold">{title}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-5 text-center text-sm text-muted">{footer}</p>}
      </div>
    </main>
  );
}
