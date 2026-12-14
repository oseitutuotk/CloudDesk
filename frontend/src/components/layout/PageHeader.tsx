import type { ReactNode } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

interface PageHeaderProps {
  title: string;
  /** One short muted line at most. */
  subtitle?: ReactNode;
  actions?: ReactNode;
}

/** Page title row. Also sets the browser tab title. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  useDocumentTitle(title);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-title font-semibold">{title}</h1>
        {subtitle && <p className="mt-0.5 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Horizontal padding and spacing shared by every page. */
export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-5 px-4 py-6 md:px-8 md:py-7">{children}</div>;
}
