import { Inbox, LayoutList, type LucideIcon } from "lucide-react";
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
  /** Icon rail (64px) instead of the full sidebar (240px). The toggle lives in the top bar. */
  collapsed: boolean;
  /** Called after a link is chosen, so the mobile drawer can close. */
  onNavigate?: () => void;
  className?: string;
}

/*
 * Every icon sits on the same vertical line in both states: the centre of
 * the 64px rail (32px from the left edge), which is also the logo's centre.
 * Only the width changes when collapsing, and labels are clipped rather than
 * moved, so nothing jumps sideways.
 *
 *   logo:  20px padding + 24px mark       -> centre at 32px
 *   links: 12px list padding + 12px link padding + 16px icon -> centre at 32px
 *
 * Sizes here are exact pixels, not spacing classes, so the alignment holds
 * whatever the spacing unit is.
 */
export function Sidebar({ collapsed, onNavigate, className }: SidebarProps) {
  const { data: me, isPending } = useMe();

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-full flex-col overflow-hidden border-r border-line bg-surface transition-[width] duration-150 ease-out",
        collapsed ? "w-rail" : "w-sidebar",
        className,
      )}
    >
      <div className="flex h-topbar shrink-0 items-center gap-[10px] px-[20px]">
        <LogoMark size={24} />
        <span
          className={cn(
            "whitespace-nowrap text-md font-semibold tracking-[-0.01em] transition-opacity duration-150",
            collapsed && "opacity-0",
          )}
          aria-hidden={collapsed}
        >
          CloudDesk
        </span>
      </div>

      <ul className="flex flex-1 flex-col gap-[6px] px-[12px] py-[12px]">
        <li>
          <SidebarLink item={userNav} collapsed={collapsed} onNavigate={onNavigate} />
        </li>
        {isPending ? (
          <li className="flex h-[36px] items-center px-[12px]">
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
      // A plain string, not NavLink's className function: the collapsed rail wraps
      // this link in a Tooltip, whose trigger merges classNames as strings and would
      // mangle a function. NavLink marks the current page with aria-current="page".
      className={cn(
        "flex h-[36px] items-center gap-[10px] whitespace-nowrap rounded-control px-[12px] text-base text-muted transition-colors",
        "hover:bg-hover hover:text-ink",
        "aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent",
      )}
    >
      <Icon aria-hidden size={16} className="shrink-0" />
      <span className={cn("transition-opacity duration-150", collapsed && "opacity-0")}>{item.label}</span>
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
