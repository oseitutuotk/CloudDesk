import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { Fragment } from "react";
import { Link, matchPath, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { useCreateTicket } from "@/features/tickets/CreateTicketProvider";
import { ticketKey } from "@/features/tickets/ticketKey";
import { AccountMenu } from "./AccountMenu";

interface Crumb {
  label: string;
  to?: string;
}

/** Breadcrumb from the URL, e.g. "All tickets / #3F2A9C" while a ticket is open. */
function useBreadcrumb(): Crumb[] {
  const { pathname, search } = useLocation();
  // "/admin/..." in the app; also matches the dev preview's "/_shell/admin".
  const admin = /(^|\/)admin(\/|$)/.test(pathname);
  const root: Crumb = admin
    ? { label: "All tickets", to: `/admin/tickets${search}` }
    : { label: "My tickets", to: `/tickets${search}` };

  const detail = matchPath("/tickets/:id", pathname) ?? matchPath("/admin/tickets/:id", pathname);
  if (detail?.params.id) return [root, { label: ticketKey(detail.params.id) }];
  return [{ label: root.label }];
}

interface TopBarProps {
  /** Phones: opens the navigation drawer. */
  onOpenMenu: () => void;
  /** Desktop: whether the sidebar is the narrow icon rail, and the toggle for it. */
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

export function TopBar({ onOpenMenu, sidebarCollapsed, onToggleSidebar }: TopBarProps) {
  const crumbs = useBreadcrumb();
  const { open: openCreate } = useCreateTicket();

  return (
    <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center gap-2 border-b border-line bg-surface px-3 md:pr-6">
      <Button variant="ghost" size="icon" aria-label="Open menu" onClick={onOpenMenu} className="md:hidden">
        <Menu size={18} />
      </Button>
      <Tooltip side="bottom" content={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!sidebarCollapsed}
          onClick={onToggleSidebar}
          className="text-muted max-md:hidden"
        >
          {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </Button>
      </Tooltip>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-1.5 text-base">
          {crumbs.map((crumb, i) => {
            const last = i === crumbs.length - 1;
            return (
              <Fragment key={crumb.label}>
                {i > 0 && <ChevronRight aria-hidden size={14} className="shrink-0 text-faint" />}
                <li className="min-w-0 truncate">
                  {crumb.to && !last ? (
                    <Link to={crumb.to} className="rounded-[2px] text-muted hover:text-ink">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? "page" : undefined} className="font-medium text-ink">
                      {crumb.label}
                    </span>
                  )}
                </li>
              </Fragment>
            );
          })}
        </ol>
      </nav>

      <div className="flex items-center gap-3">
        <Tooltip
          side="bottom"
          content={
            <span className="flex items-center gap-1.5">
              Create ticket
              <kbd className="rounded-[3px] bg-white/15 px-1 font-sans text-[11px]">C</kbd>
            </span>
          }
        >
          <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate} className="max-sm:hidden">
            Create
          </Button>
        </Tooltip>
        <Button variant="primary" size="icon" aria-label="Create ticket" onClick={openCreate} className="sm:hidden">
          <Plus size={18} />
        </Button>
        <AccountMenu />
      </div>
    </header>
  );
}
