import { Inbox, LayoutList, PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";
import { useMe } from "@/hooks/useMe";
import { cn } from "@/lib/cn";
import { LogoMark } from "./LogoMark";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const userNav: NavItem = { to: "/tickets", label: "My tickets", icon: Inbox };
const adminNav: NavItem = { to: "/admin/tickets", label: "All tickets", icon: LayoutList };

interface SidebarProps {
  collapsed: boolean;
  /** Omit to hide the collapse control (the mobile drawer has none). */
  onToggleCollapsed?: () => void;
  /** Called after a link is chosen, so the mobile drawer can close. */
  onNavigate?: () => void;
  className?: string;
}

export function Sidebar({ collapsed, onToggleCollapsed, onNavigate, className }: SidebarProps) {
  const { data: me, isPending } = useMe();

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-full flex-col border-r border-line bg-surface transition-[width] duration-150 ease-out",
        collapsed ? "w-rail" : "w-sidebar",
        className,
      )}
    >
      <div className={cn("flex h-topbar shrink-0 items-center gap-2.5", collapsed ? "justify-center" : "px-5")}>
        <LogoMark size={24} />
        {!collapsed && <span className="text-md font-semibold tracking-[-0.01em]">CloudDesk</span>}
      </div>

      <ul className={cn("flex flex-1 flex-col gap-0.5 py-3", collapsed ? "px-3" : "px-3")}>
        <li>
          <SidebarLink item={userNav} collapsed={collapsed} onNavigate={onNavigate} />
        </li>
        {isPending ? (
          <li className={cn("flex h-8 items-center", collapsed ? "justify-center" : "px-2.5")}>
            <Skeleton className={collapsed ? "size-4" : "h-3.5 w-24"} />
          </li>
        ) : (
          me?.isAdmin && (
            <li>
              <SidebarLink item={adminNav} collapsed={collapsed} onNavigate={onNavigate} />
            </li>
          )
        )}
      </ul>

      {onToggleCollapsed && (
        <div className={cn("shrink-0 border-t border-line p-3", collapsed && "flex justify-center")}>
          <Tooltip content={collapsed ? "Expand sidebar" : undefined} side="right">
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className={cn(
                "flex h-8 items-center gap-2.5 rounded-control text-sm text-muted transition-colors hover:bg-hover hover:text-ink",
                collapsed ? "w-8 justify-center" : "w-full px-2.5",
              )}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
              {!collapsed && "Collapse"}
            </button>
          </Tooltip>
        </div>
      )}
    </nav>
  );
}

function SidebarLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const link = (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          "flex h-8 items-center gap-2.5 rounded-control text-base transition-colors",
          collapsed ? "w-10 justify-center" : "px-2.5",
          isActive ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-ink",
        )
      }
    >
      <Icon aria-hidden size={16} className="shrink-0" />
      {!collapsed && item.label}
    </NavLink>
  );

  return collapsed ? (
    <Tooltip content={item.label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}
